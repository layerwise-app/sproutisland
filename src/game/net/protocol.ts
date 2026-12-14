import type { Input, Player, Snapshot, World } from '../sim.ts';

export const version = 1;
export type Reason =
  | 'full'
  | 'version'
  | 'closed'
  | 'expired'
  | 'missing'
  | 'network'
  | 'signaling'
  | 'unsupported';
export type Base = {
  type: 'base';
  revision: number;
  run: number;
  frame: Snapshot;
};
export type Message =
  | {
      type: 'join';
      version: number;
      name: string;
      color: number;
      token: string;
    }
  | { type: 'welcome'; id: number; token: string; seq: number }
  | { type: 'error'; reason: Reason }
  | { type: 'start' | 'leave' }
  | Base
  | ArrayBuffer;

export interface Link {
  send(message: Message): void;
  receive?: (message: Message) => void;
  onClose?: () => void;
  close(): void;
}

// Mirror the remote client's protocol without sending the host's own data over RTC.
export function loopback(): [Link, Link] {
  let closed = false;
  function half(other: () => Link): Link {
    return {
      send(message) {
        if (!closed) queueMicrotask(() => other().receive?.(message));
      },
      close() {
        if (closed) return;
        closed = true;
        queueMicrotask(() => other().onClose?.());
      }
    };
  }
  const a: Link = half(() => b),
    b: Link = half(() => a);
  return [a, b];
}

// Repeat the unacknowledged tail so a lost packet doesn't swallow a jump.
export function encodeInput(run: number, queue: Input[]) {
  const samples = queue.slice(-16);
  const out = new DataView(new ArrayBuffer(8 + 5 * samples.length));
  out.setUint32(0, run);
  out.setUint32(4, samples.at(-1)!.seq);
  samples.forEach((m, i) => {
    const pos = 8 + 5 * i;
    out.setInt16(pos, Math.round(m.x * 1000));
    out.setInt16(pos + 2, Math.round(m.s * 1000));
    out.setUint8(pos + 4, +m.g + 2 * +m.j + 4 * +m.d);
  });
  return out.buffer;
}
export function decodeInput(data: ArrayBuffer, run: number) {
  if (data.byteLength < 13 || data.byteLength > 88 || (data.byteLength - 8) % 5)
    return;
  const buf = new DataView(data);
  const seq = buf.getUint32(4);
  if (buf.getUint32(0) !== run || seq < (data.byteLength - 8) / 5) return;
  const moves: number[][] = [];
  for (let pos = 8; pos < data.byteLength; pos += 5) {
    moves.push([
      buf.getInt16(pos),
      buf.getInt16(pos + 2),
      buf.getUint8(pos + 4)
    ]);
  }
  return { seq, moves };
}

const motion = [
  'x',
  's',
  'y',
  'vx',
  'vs',
  'vy',
  'face',
  'drum',
  'ground',
  'grace',
  'buffer',
  'glide',
  'dive',
  'slide',
  'stun',
  'safe',
  'respawn',
  'cp',
  'best',
  'at',
  'crowns',
  'rank',
  'seq',
  'boost',
  'land',
  'bumps',
  'jet',
  'slip'
] as const;
const flags = ['flying', 'used', 'out', 'shortcut'] as const;
const clock = [
  't',
  'timer',
  'tilt',
  'omega',
  'bar',
  'clock',
  'gust',
  'dir',
  'tip',
  'fallAt'
] as const;

// Deltas are independently decodable against the last reliable phase/roster
// change. No chain of missing packets to repair after loss or reordering.
export function encodeFrame(base: Base, w: World, revision: number) {
  const data = new DataView(new ArrayBuffer(2304));
  let offset = 0;
  function uint(n: number) {
    data.setUint32(offset, n);
    offset += 4;
  }
  function float(n: number) {
    data.setFloat32(offset, n);
    offset += 4;
  }
  uint(base.revision);
  uint(revision);
  for (const k of clock) float(w[k]);
  for (const v of w.pads) float(v);
  for (const list of [w.dropped, w.order]) {
    uint(list.length);
    for (const v of list) uint(v);
  }
  w.people.forEach((p, i) => {
    const ref = base.frame.w.people[i];
    const start = offset;
    offset += 4;
    let mask = 0;
    for (let j = 0; j < motion.length; j++) {
      const key = motion[j];
      if (p[key] === ref[key]) continue;
      mask |= 1 << j;
      float(p[key]);
    }
    for (let j = 0; j < flags.length; j++)
      if (p[flags[j]]) mask |= 1 << (28 + j);
    data.setUint32(start, mask);
  });
  return data.buffer.slice(0, offset);
}
export function decodeFrame(base: Base, data: ArrayBuffer, latest: number) {
  if (data.byteLength < 8 || data.byteLength > 2304) return;
  const buf = new DataView(data);
  let offset = 0;
  function uint() {
    offset += 4;
    return buf.getUint32(offset - 4);
  }
  function float() {
    offset += 4;
    const n = buf.getFloat32(offset - 4);
    if (!Number.isFinite(n)) throw new RangeError();
    return n;
  }
  if (uint() !== base.revision) return;
  const revision = uint();
  if (revision <= latest) return;
  try {
    const w = { ...base.frame.w };
    for (const k of clock) w[k] = float();
    w.pads = w.pads.map(float);
    function list() {
      const count = uint();
      if (count > 16) throw new RangeError();
      return Array.from({ length: count }, () => uint() | 0);
    }
    w.dropped = list();
    w.order = list();
    w.people = w.people.map((ref): Player => {
      const p = { ...ref };
      const mask = uint();
      for (let i = 0; i < motion.length; i++)
        if (mask & (1 << i)) p[motion[i]] = float();
      for (let i = 0; i < flags.length; i++)
        p[flags[i]] = !!(mask & (1 << (28 + i)));
      return p;
    });
    if (offset === data.byteLength)
      return { revision, frame: { ...base.frame, w } };
  } catch {
    // Truncated or invalid packets are discarded.
  }
}
