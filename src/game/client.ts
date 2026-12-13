import type { Quality } from './resolution.ts';
import { type Input, type Snapshot } from './sim.ts';
import { soundBank, type Cue } from './audio.ts';
type Reply = Snapshot & {
  error?: string;
  token?: string;
  id: number;
  revision?: number;
  applied?: number;
};
export function client(
  onState: (s: Snapshot | null) => void,
  notify: (s: string) => void
) {
  let ws: WebSocket | undefined,
    again = 0,
    seq = 0,
    generation = 0,
    pulse = 0,
    timeout = 0,
    requestStart = false,
    room = '',
    key = '';
  let expedite: (() => void) | undefined;
  const audio = soundBank();
  const standalone = import.meta.env.VITE_GAME_WS;
  const http = (data: string) =>
    fetch('/sprout-ws', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: data,
      signal: AbortSignal.timeout(6500),
      keepalive: true
    }).then((r) => r.json() as Promise<Reply>);
  const api = {
    color: 0,
    quality: 'high' as Quality,
    mute: false,
    en: false,
    id: 0,
    watch: 0,
    frame: null as Snapshot | null,
    queue: [] as Input[],
    busy: false,
    audio,
    sound(cue: Cue = 'tap', volume = 0.6, rate = 1) {
      if (!api.mute) audio.play(cue, volume, rate);
    },
    send(type: string) {
      if (standalone) {
        if (ws?.readyState === 1) ws.send(JSON.stringify({ type }));
        return;
      }
      if (type === 'start') requestStart = true;
      if (type === 'leave' && key)
        void http(JSON.stringify({ type, code: room, token: key })).catch(
          () => {}
        );
    },
    input(state: Input) {
      const i = { ...state, seq: ++seq };
      if (standalone && ws?.readyState === 1)
        ws.send(JSON.stringify({ ...i, type: 'i' }));
      api.queue.push(i);
      if (i.j || i.d) expedite?.();
      if (api.queue.length > (standalone ? 12 : 32)) api.queue.shift();
    },
    leave(explicit = true) {
      generation++;
      clearTimeout(again);
      clearTimeout(pulse);
      clearTimeout(timeout);
      expedite = undefined;
      if (explicit) {
        api.send('leave');
        history.replaceState(null, '', location.pathname);
        sessionStorage.removeItem('sprout');
      }
      ws?.close();
      ws = undefined;
      room = key = '';
      requestStart = false;
      api.id = api.watch = 0;
      api.busy = false;
      api.frame = null;
      api.queue = [];
      onState(null);
    },
    join(name: string, code = '', token = '') {
      if (api.busy || ws?.readyState === 1 || (api.frame && !token)) return;
      const gen = ++generation;
      api.busy = true;
      const hello = { type: 'join', code, name, color: api.color, token };
      let inflight = 0,
        revision = 0,
        saveSeat = false,
        failures = 0,
        useHttp = false,
        attempted = false,
        last = 0;
      function retry() {
        if (gen !== generation) return;
        clearTimeout(timeout);
        clearTimeout(pulse);
        if (!standalone && !useHttp) {
          useHttp = true;
          ws?.close();
          ws = undefined;
          send({ ...hello, code, token });
          return;
        }
        generation++;
        ws?.close();
        ws = undefined;
        api.busy = false;
        if (!token) {
          notify(
            api.en
              ? 'Room service unavailable. Try again.'
              : '未能连接房间服务，请重试'
          );
          return;
        }
        notify(api.en ? 'Reconnecting…' : '正在重新连接…');
        again = window.setTimeout(() => api.join(name, code, token), 850);
      }
      function send(packet: { type: string; [k: string]: unknown }) {
        if (gen !== generation) return;
        const data = JSON.stringify(packet);
        last = performance.now();
        if (useHttp) {
          inflight++;
          void http(data)
            .then((msg) => {
              inflight--;
              failures = 0;
              receive(msg);
            })
            .catch(() => {
              inflight--;
              if (!pulse || ++failures >= 4) retry();
            });
          return;
        }
        if (ws?.readyState !== 1) {
          retry();
          return;
        }
        ws.send(data);
        if (!standalone) timeout = window.setTimeout(retry, 5500);
      }
      function schedule(delay: number) {
        clearTimeout(pulse);
        pulse = window.setTimeout(exchange, delay);
      }
      expedite = () => {
        if (useHttp && gen === generation) schedule(0);
      };
      function exchange() {
        pulse = 0;
        if (gen !== generation) return;
        const running = api.frame?.w.phase === 'run';
        if (useHttp && inflight >= (running ? 6 : 1)) {
          schedule(32);
          return;
        }
        const q = api.queue;

        const type = requestStart ? 'start' : 'pulse';
        requestStart = false;
        send({
          round: api.frame?.w.round,
          seq: q.at(-1)?.seq ?? seq,
          moves: q.map((i) => [
            Math.round(i.x * 1000),
            Math.round(i.s * 1000),
            +i.g + 2 * +i.j + 4 * +i.d
          ]),
          type,
          code,
          token
        });
        // Overlap high-latency HTTP requests without allowing unbounded backlogs.
        if (running && useHttp) schedule(95);
      }
      function receive(msg: Reply) {
        if (gen !== generation) return;
        clearTimeout(timeout);
        if (msg.revision) {
          if (msg.revision <= revision) return;
          revision = msg.revision;
        }
        if (msg.error) {
          const messages: Record<string, string[]> = {
            missing: [
              '房间不存在，请核对房间码',
              'Room not found. Check the code.'
            ],
            full: ['房间已满', 'Room is full.'],
            expired: [
              '房间已过期，请重新加入',
              'Session expired. Please rejoin.'
            ],
            busy: ['房间繁忙，请稍后再试', 'Room busy. Try again shortly.']
          };
          const reason = msg.error.includes('不存在')
            ? 'missing'
            : msg.error.includes('已满')
              ? 'full'
              : msg.error;
          if (reason === 'busy' && token) {
            retry();
            return;
          }
          api.leave();
          notify(messages[reason]?.[Number(api.en)] ?? msg.error);
          return;
        }
        if (msg.token) {
          key = token = msg.token;
          room = code = msg.code;
          api.id = msg.id;
          api.watch = 0;
          api.busy = false;
          seq = msg.applied ?? 0;
          api.queue = [];
          saveSeat = true;
          const url = new URL(location.href);
          url.searchParams.set('room', code);
          history.replaceState(null, '', url);
          notify('');
          if (!msg.w) return;
        }
        if (saveSeat) {
          const seat = msg.seats.find((s) => s.id === api.id);
          if (seat) {
            name = seat.name;
            api.color = seat.color;
            sessionStorage.setItem(
              'sprout',
              JSON.stringify({ code, token, name, color: seat.color })
            );
            saveSeat = false;
          }
        }
        const frame: Snapshot = {
          code: msg.code,
          host: msg.host,
          w: msg.w,
          seats: msg.seats
        };
        const prev = api.frame?.w,
          cur = frame.w,
          me = cur.people.find((p) => p.id === api.id);
        api.queue =
          me && cur.phase === 'run'
            ? api.queue.filter((i) => i.seq > me.seq)
            : [];
        if (
          cur.phase === 'ready' &&
          Math.ceil(prev?.timer ?? 0) !== Math.ceil(cur.timer)
        )
          api.sound('count', 0.65, 1.1);
        if (prev?.phase !== cur.phase) {
          if (cur.phase === 'run') api.sound('start');
          if (cur.phase === 'end') api.sound('win');
          if (cur.phase === 'score' && !me?.rank) api.sound('out');
        }
        if (
          prev?.round === cur.round &&
          me?.rank &&
          !prev.people.find((p) => p.id === me.id)?.rank &&
          cur.phase !== 'end'
        )
          api.sound('qualify');
        api.frame = frame;
        onState(frame);
        if (!standalone && !(useHttp && cur.phase === 'run' && pulse)) {
          const delay =
            cur.phase === 'lobby' || cur.phase === 'end'
              ? 420
              : cur.phase === 'run'
                ? 66
                : 98;
          schedule(Math.max(0, delay - (performance.now() - last)));
        }
      }
      // The Layerwise public gateway currently rejects WebSocket upgrades.
      if (
        !standalone &&
        (location.hostname.endsWith('.layerwise.site') ||
          new URLSearchParams(location.search).has('http'))
      ) {
        retry();
        return;
      }
      const url =
        standalone ||
        (location.protocol === 'https:' ? 'wss://' : 'ws://') +
          location.host +
          '/sprout-ws';
      const socket = (ws = new WebSocket(url));
      timeout = window.setTimeout(retry, 3400);
      socket.onopen = () => {
        if (ws !== socket) return;
        clearTimeout(timeout);
        attempted = true;
        send(hello);
      };
      socket.onmessage = (e) => {
        if (ws === socket && attempted) receive(JSON.parse(e.data));
      };
      socket.onclose = () => {
        if (ws === socket) retry();
      };
    }
  };
  return api;
}
export type Client = ReturnType<typeof client>;
