import { and, eq, lt, sql } from 'drizzle-orm';
import { db } from '~/db';
import { raceRooms as rooms } from '~/db/schema';
import {
  world,
  tick,
  player,
  nextRound,
  idle,
  clamp,
  C,
  type Seat,
  type Input,
  type World
} from './sim.ts';

type Member = Seat & {
  token: string;
  seen: number;
  applied: number;
  control: Input;
};
type Room = { members: Member[]; w: World; index: number; time: number };
type Packet = Partial<Input> & {
  type: string;
  moves?: number[][];
  round?: number;
  token?: string;
  name?: string;
  color?: number;
  code?: string;
};
type Inbox = Record<
  string,
  { seen: number; round: number; seq: number; moves: number[][] }
>;
function readMove(item: Inbox[string], applied: number) {
  const first = item.seq - item.moves.length + 1;
  const seq = Math.max(first, applied + 1);
  const move = item.moves[seq - first];
  if (!move) return;
  const [x, s, buttons] = move;
  return {
    x: clamp(x / 1000, -1, 1),
    s: clamp(s / 1000, -1, 1),
    g: !!(buttons & 1),
    j: !!(buttons & 2),
    d: !!(buttons & 4),
    seq
  };
}
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const lifetime = 1000 * 60 * 30;
function member(msg: Packet, id: number): Member {
  return {
    id,
    token: crypto.randomUUID(),
    name:
      typeof msg.name === 'string' && msg.name.trim()
        ? msg.name.trim().slice(0, 12)
        : 'Sprout',
    color: clamp(Number(msg.color) | 0, 0, 5),
    seen: Date.now(),
    online: true,
    applied: 0,
    control: idle()
  };
}
function result(code: string, room: Room, revision: number, who?: Member) {
  const seats = room.members.map(({ id, name, color, online }) => ({
    id,
    name,
    color,
    online
  }));
  return {
    code,
    w: room.w,
    revision,
    seats,
    host: seats[0]?.id,
    ...(who ? { id: who.id, token: who.token, applied: who.applied } : {})
  };
}
function expire(room: Room, m: Member) {
  room.members = room.members.filter((v) => v !== m);
  const p = room.w.people.find((v) => v.id === m.id);
  if (p) p.bot = true;
}
function advance(room: Room, mail: Inbox, now: number) {
  const inputs = new Map<number, Input>();
  for (const m of room.members) {
    const item = mail[m.token];
    if (item && item.seen >= m.seen) {
      m.seen = item.seen;
    }
    m.online = now - m.seen < 3000;
    if (now - m.seen > 15000) expire(room, m);
    if (now - m.seen > 450) m.control = idle();
    inputs.set(m.id, m.control);
  }
  // Advance only on the server clock. Every visitor can wake the simulation,
  // but just one revision of a given tick can win the conditional write.
  const interval = 1000 * C.dt;
  room.time = Math.max(room.time, now - 1000);
  while (now - room.time >= interval) {
    room.time += interval;
    const phase = room.w.phase;
    if (phase === 'lobby' || phase === 'end') {
      room.time = now;
      break;
    }
    // Replay each buffered sample exactly once at server tick speed, even if
    // one request spans a press and a release or arrives after the next one.
    if (phase === 'run') {
      for (const m of room.members) {
        const item = mail[m.token];
        const move =
          item?.moves && item.round === room.w.round && now - item.seen < 1000
            ? readMove(item, m.applied)
            : undefined;
        if (move) {
          m.applied = move.seq;
          m.control = move;
        } else m.control = { ...idle(), seq: m.applied };
        inputs.set(m.id, m.control);
      }
    }
    tick(room.w, inputs);
    if (phase !== room.w.phase) {
      for (const m of room.members) {
        m.control = idle();
        inputs.set(m.id, m.control);
      }
    }
  }
}
export async function exchange(msg: Packet) {
  const join = msg.type === 'join';
  const now = Date.now();
  if (join && !msg.code) {
    const m = member(msg, 1);
    const room: Room = { members: [m], w: world(), index: 1, time: now };
    await db.delete(rooms).where(lt(rooms.updated, now - lifetime));
    for (let n = 0; n < 4; n++) {
      const code = Array.from(
        crypto.getRandomValues(new Uint8Array(5)),
        (b) => alphabet[b % alphabet.length]
      ).join('');
      const added = await db
        .insert(rooms)
        .values({
          code,
          payload: JSON.stringify(room),
          version: 1,
          updated: now
        })
        .onConflictDoNothing()
        .returning({ code: rooms.code });
      if (added.length) return result(code, room, 1, m);
    }
    return { error: 'busy' };
  }
  const code = msg.code,
    token = msg.token;
  if (typeof code !== 'string' || !/^[A-Z0-9]{5}$/.test(code))
    return { error: 'missing' };
  const key = eq(rooms.code, code);
  const poll = msg.type === 'pulse';
  const auth = typeof token === 'string' && /^[a-f0-9-]{36}$/.test(token);
  if (!join && !auth) return { error: 'expired' };
  const seq = Number.isSafeInteger(msg.seq) ? msg.seq! : 0;
  const moves = msg.moves ?? [];
  if (
    !Array.isArray(moves) ||
    moves.length > 32 ||
    moves.some(
      (v) =>
        !Array.isArray(v) || v.length !== 3 || !v.every(Number.isSafeInteger)
    )
  )
    return { error: 'invalid' };
  const path = '$."' + token + '"';
  const packet = JSON.stringify({ seen: now, seq, moves, round: msg.round });
  const get = async () => (await db.select().from(rooms).where(key))[0];
  // SQLite updates a single player's inbox atomically without replacing
  // someone else's packet while a simulation step is in flight.
  let row = poll
    ? (
        await db
          .update(rooms)
          .set({
            inbox: sql`case when coalesce(json_extract(${rooms.inbox}, ${path + '.seq'}),-1) > ${seq}
            then ${rooms.inbox} else json_set(${rooms.inbox}, ${path}, json(${packet})) end`
          })
          .where(
            and(
              key,
              sql`exists (select 1 from json_each(${rooms.payload}, '$.members') where json_extract(value, '$.token')=${token})`
            )
          )
          .returning()
      )[0]
    : await get();
  for (let attempt = 0; attempt < 6; attempt++) {
    if (!row || now - row.updated > lifetime)
      return { error: poll ? 'expired' : 'missing' };
    const room = JSON.parse(row.payload) as Room;
    const mail = JSON.parse(row.inbox) as Inbox;
    const clock = Date.now();
    advance(room, mail, clock);
    let m = room.members.find((v) => v.token === token);
    if (join) {
      if (!room.members.length) return { error: 'missing' };
      if (!m) {
        if (room.members.length >= 16) return { error: 'full' };
        m = member(msg, ++room.index);
        room.members.push(m);
      } else {
        m.seen = clock;
        m.online = true;
        // Skip any packets still in flight from the previous page.
        m.applied = Math.max(m.applied, mail[m.token]?.seq ?? 0) + 32;
        m.control = idle();
      }
    } else if (!m) return { error: 'expired' };
    if (msg.type === 'leave') expire(room, m);
    if (
      msg.type === 'start' &&
      room.members[0] === m &&
      ['lobby', 'end'].includes(room.w.phase)
    ) {
      room.w = world();
      room.w.people = room.members.map((v) => player(v.id, v.name, v.color));
      for (let i = room.w.people.length; i < 16; i++)
        room.w.people.push(
          player(-i - 1, 'Sprout ' + (i + 1), (i + 2) % 6, true)
        );
      nextRound(room.w, 1);
      room.time = clock;
    }
    const updated = await db
      .update(rooms)
      .set({
        payload: JSON.stringify(room),
        updated: clock,
        version: row.version + 1,
        ...(auth && (join || msg.type === 'leave')
          ? { inbox: sql`json_remove(${rooms.inbox},${'$."' + token + '"'})` }
          : {})
      })
      .where(and(key, eq(rooms.version, row.version)))
      .returning({ version: rooms.version });
    if (updated.length)
      return result(code, room, row.version + 1, join ? m : undefined);
    row = await get();
    if (poll && row) {
      const latest = JSON.parse(row.payload) as Room;
      if (!latest.members.some((v) => v.token === token))
        return { error: 'expired' };
      return result(code, latest, row.version);
    }
  }
  return { error: 'busy' };
}

export async function handle(raw: string) {
  if (raw.length > 1400) return { error: 'invalid' };
  try {
    const data = JSON.parse(raw);
    if (!data || !['join', 'pulse', 'leave', 'start'].includes(data.type))
      return { error: 'invalid' };
    return await exchange(data);
  } catch (err) {
    console.error('Room exchange failed', err);
    return { error: 'busy' };
  }
}
