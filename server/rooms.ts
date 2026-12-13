import { WebSocketServer, WebSocket } from 'ws';
import { randomInt, randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import {
  C,
  world,
  player,
  tick,
  nextRound,
  idle,
  clamp,
  type Input,
  type Seat
} from '../src/game/sim.ts';

type Member = Seat & {
  socket: WebSocket;
  token: string;
  until: number;
  input: Input;
};
function create(code: string) {
  return {
    code,
    w: world(),
    host: 0,
    members: new Map<string, Member>(),
    index: 0
  };
}
type Room = ReturnType<typeof create>;
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function start(r: Room) {
  r.w = world();
  r.w.people = Array.from(r.members.values(), (m) =>
    player(m.id, m.name, m.color)
  );
  for (let n = r.w.people.length; n < 16; n++)
    r.w.people.push(player(-n - 1, '小芽 ' + (n + 1), (n + 2) % 6, true));
  nextRound(r.w, 1);
}
function snapshot(r: Room) {
  const seats = Array.from(
    r.members.values(),
    ({ id, name, color, online }) => ({ id, name, color, online })
  );
  const msg = JSON.stringify(
    { code: r.code, w: r.w, host: r.host, seats },
    (_, v) =>
      typeof v === 'number' && !Number.isInteger(v)
        ? Math.round(v * 10000) / 10000
        : v
  );
  for (const m of r.members.values())
    if (m.online && m.socket.bufferedAmount < 130000) m.socket.send(msg);
}
function expire(r: Room, m: Member) {
  r.members.delete(m.token);
  const p = r.w.people.find((p) => p.id === m.id);
  if (p) p.bot = true;
  if (m.id === r.host)
    r.host =
      Array.from(r.members.values()).sort(
        (a, b) => Number(b.online) - Number(a.online)
      )[0]?.id ?? 0;
}
export function attach(server: Server) {
  const rooms = new Map<string, Room>();
  const pendingPong = new Set<WebSocket>();
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
  server.on('upgrade', (req, socket, head) => {
    if (req.url !== '/sprout-ws') return;
    if (
      process.env.GAME_ORIGIN &&
      req.headers.origin !== process.env.GAME_ORIGIN
    ) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) =>
      wss.emit('connection', ws, req)
    );
  });
  wss.on('connection', (ws) => {
    let r: Room | undefined, m: Member | undefined;
    const close = (error: string) => {
      ws.send(JSON.stringify({ error }));
      ws.close();
    };
    ws.on('error', () => ws.terminate());
    ws.on('pong', () => pendingPong.delete(ws));
    const handshake = setTimeout(() => {
      if (!m) ws.terminate();
    }, 8000);
    ws.on('message', (buf) => {
      let msg;
      try {
        msg = JSON.parse(buf.toString());
      } catch {
        return;
      }
      if (!msg) return;
      if (!m || !r) {
        if (msg.type !== 'join') return;
        if (!msg.code) {
          let code;
          do {
            code = Array.from(
              { length: 5 },
              () => alphabet[randomInt(alphabet.length)]
            ).join('');
          } while (rooms.has(code));
          r = create(code);
          rooms.set(code, r);
        } else r = rooms.get(msg.code);
        if (!r) return close('房间不存在，请核对房间码');
        m = r.members.get(msg.token);
        if (!m) {
          if (r.members.size >= 16) return close('房间已满');
          m = {
            id: ++r.index,
            token: randomUUID(),
            name: String(msg.name || '方块芽')
              .trim()
              .slice(0, 12),
            color: clamp(Number(msg.color) | 0, 0, 5),
            input: idle(),
            online: true,
            socket: ws,
            until: 0
          };
          r.members.set(m.token, m);
          r.host ||= m.id;
        } else {
          const old = m.socket;
          m.socket = ws;
          old.close();
          m.online = true;
          m.input = idle();
        }
        ws.send(JSON.stringify({ token: m.token, id: m.id, code: r.code }));
        snapshot(r);
        return;
      }
      if (m.socket !== ws || !r.members.has(m.token)) return;
      if (msg.type === 'leave') {
        expire(r, m);
        ws.close();
        return;
      }
      if (
        msg.type === 'start' &&
        m.id === r.host &&
        ['lobby', 'end'].includes(r.w.phase)
      )
        start(r);
      if (
        r.w.phase === 'run' &&
        msg.type === 'i' &&
        Number.isSafeInteger(msg.seq) &&
        msg.seq > m.input.seq &&
        Number.isFinite(msg.x) &&
        Number.isFinite(msg.s)
      ) {
        m.input = {
          seq: msg.seq,
          x: clamp(msg.x, -1, 1),
          s: clamp(msg.s, -1, 1),
          j: !!msg.j || m.input.j,
          d: !!msg.d || m.input.d,
          g: !!msg.g
        };
      }
    });
    ws.on('close', () => {
      clearTimeout(handshake);
      pendingPong.delete(ws);
      if (m?.socket === ws) {
        m.online = false;
        m.until = Date.now() + 15000;
        m.input = idle();
      }
    });
  });
  let prev = performance.now(),
    acc = 0,
    n = 0;
  const task = setInterval(() => {
    const now = performance.now();
    acc += Math.min(0.5, (now - prev) / 1000);
    prev = now;
    while (acc >= C.dt) {
      acc -= C.dt;
      n++;
      if (n % 240 === 0)
        for (const ws of wss.clients) {
          if (pendingPong.has(ws)) {
            ws.terminate();
            continue;
          }
          pendingPong.add(ws);
          ws.ping();
        }
      for (const r of rooms.values()) {
        for (const m of r.members.values())
          if (!m.online && Date.now() > m.until) expire(r, m);
        if (!r.members.size) {
          rooms.delete(r.code);
          continue;
        }
        if (r.w.phase !== 'lobby' && r.w.phase !== 'end') {
          const phase = r.w.phase;
          tick(
            r.w,
            new Map(Array.from(r.members.values(), (m) => [m.id, m.input]))
          );
          if (phase === 'run' && r.w.phase !== phase)
            for (const m of r.members.values()) m.input = idle();
        }
        if (n % (r.w.phase === 'lobby' || r.w.phase === 'end' ? 15 : 2) === 0)
          snapshot(r);
      }
    }
  }, 10).unref();
  server.on('close', () => {
    clearInterval(task);
    wss.close();
  });
}
