import test from 'node:test';
import assert from 'node:assert/strict';
import { HostRoom } from '../src/game/net/room.ts';
import {
  decodeFrame,
  encodeFrame,
  loopback,
  encodeInput,
  version,
  type Base,
  type Link,
  type Reason
} from '../src/game/net/protocol.ts';
import {
  idle,
  world,
  player,
  nextRound,
  tick,
  type Snapshot
} from '../src/game/sim.ts';
import { fillBots } from '../src/game/names.ts';

const flush = () => new Promise<void>((resolve) => setImmediate(resolve));
async function enter(room: HostRoom, local = false, token = '') {
  const [host, remote] = loopback();
  const seat = { id: 0, token: '', reason: undefined as Reason | undefined };
  let base: Base,
    frame: Snapshot,
    revision = 0;
  remote.receive = (msg) => {
    if (msg instanceof ArrayBuffer) {
      const result = decodeFrame(base, msg, revision);
      if (result) {
        frame = result.frame;
        revision = result.revision;
      }
    } else if (msg.type === 'welcome') Object.assign(seat, msg);
    else if (msg.type === 'base') {
      base = msg;
      frame = msg.frame;
      revision = msg.revision;
    } else if (msg.type === 'error') seat.reason = msg.reason;
  };
  room.accept(host, local);
  remote.send({ type: 'join', version, token, name: 'Sprout', color: 3 });
  await flush();
  return { seat, remote, read: () => frame, run: () => base.run };
}
async function send(link: Link, msg: Parameters<Link['send']>[0]) {
  link.send(msg);
  await flush();
}

test('host authority, late join, movement replay, reconnect and bot takeover', async () => {
  const room = new HostRoom('ABCDE');
  const a = await enter(room, true),
    b = await enter(room);
  const pair = a.read().seats;
  assert.equal(new Set(pair.map((p) => p.name)).size, 2);
  assert.equal(new Set(pair.map((p) => p.color)).size, 2);
  assert(!JSON.stringify(a.read()).includes(b.seat.token));
  await send(b.remote, { type: 'start' });
  assert.equal(a.read().w.phase, 'lobby');
  await send(a.remote, { type: 'start' });
  const late = await enter(room);
  assert.equal(late.read().w.people.length, 16);
  assert(!late.read().w.people.some((p) => p.id === late.seat.id));
  for (let i = 0; i < 90; i++) room.step();
  await flush();
  assert.equal(a.read().w.phase, 'run');
  const move = { ...idle(), x: 1, seq: 1, j: true };
  await send(b.remote, encodeInput(b.run(), [move, { ...idle(), seq: 2 }]));
  await send(b.remote, encodeInput(b.run(), [{ ...idle(), seq: 1 }]));
  await send(b.remote, encodeInput(b.run() - 1, [{ ...idle(), seq: 3 }]));
  await send(b.remote, new ArrayBuffer(7));
  room.step();
  room.step();
  await flush();
  assert.equal(a.read().w.people[1].seq, 2);
  assert(a.read().w.people[1].vy > 0);
  assert.deepEqual(b.read(), a.read());
  b.remote.close();
  await flush();
  assert(!a.read().seats[1].online);
  const back = await enter(room, false, b.seat.token);
  assert.equal(back.seat.id, b.seat.id);
  assert.deepEqual(back.read().seats[1], pair[1]);
  await send(back.remote, encodeInput(back.run(), [{ ...idle(), seq: 3 }]));
  room.step();
  await flush();
  assert.equal(a.read().w.people[1].seq, 3);
  back.remote.close();
  await flush();
  room.step(performance.now() + 15001);
  await flush();
  assert(a.read().w.people[1].bot);
  assert(!a.read().seats.some((s) => s.id === b.seat.id));
  assert.equal((await enter(room, false, b.seat.token)).seat.reason, 'expired');
  room.close();
  await flush();
  assert.equal(late.seat.reason, 'closed');
});

test('16 distinct seats, refusal when full, explicit leave frees a seat', async () => {
  const room = new HostRoom('ABCDE');
  const a = await enter(room, true);
  for (let n = 0; n < 14; n++) await enter(room);
  const b = await enter(room);
  assert.equal((await enter(room)).seat.reason, 'full');
  await send(b.remote, { type: 'leave' });
  assert.equal(a.read().seats.length, 15);
  assert((await enter(room)).seat.id > 16);
  room.close();
});

test('binary deltas survive loss, ignore reordering and retain all dynamic fields', () => {
  const w = world();
  w.people = [player(1, 'Sprout', 1)];
  fillBots(w.people);
  nextRound(w, 1);
  w.phase = 'run';
  w.timer = 90;
  const base: Base = {
    type: 'base',
    run: 1,
    revision: 1,
    frame: { code: 'ABCDE', host: 1, seats: [], w: structuredClone(w) }
  };
  for (let i = 0; i < 81; i++) tick(w, new Map());
  w.order.push(-3);
  w.dropped.push(5);
  Object.assign(w.people[0], {
    shortcut: true,
    out: true,
    used: true,
    flying: true,
    seq: 15
  });
  const packet = encodeFrame(base, w, 82);
  const result = decodeFrame(base, packet, 1)!;
  assert.equal(result.revision, 82);
  assert.equal(decodeFrame(base, packet, 83), undefined);
  assert.equal(decodeFrame({ ...base, revision: 2 }, packet, 1), undefined);
  assert.equal(decodeFrame(base, packet.slice(0, -1), 1), undefined);
  const approx = (v: unknown) =>
    JSON.parse(
      JSON.stringify(v, (_, n) => (typeof n === 'number' ? Math.fround(n) : n))
    );
  assert.deepEqual(approx(result.frame.w), approx(w));
  assert.ok(packet.byteLength < 1200);
});

test('two clients stay in sync through four rounds, finals and rematch', async () => {
  const room = new HostRoom('ABCDE');
  const host = await enter(room, true);
  const guest = await enter(room);
  await send(host.remote, { type: 'start' });
  const phases = new Set<string>();
  for (let batch = 0; batch < 600; batch++) {
    for (let i = 0; i < 30; i++) room.step();
    await flush();
    const w = host.read().w;
    assert.deepEqual(guest.read(), host.read());
    phases.add(w.round + '-' + w.phase);
    if (w.phase === 'end') break;
  }
  for (let r = 1; r <= 4; r++) assert.ok(phases.has(r + '-run'));
  const result = host.read().w;
  assert.equal(result.phase, 'end');
  assert.equal(new Set(result.order).size, 3);
  assert.deepEqual(guest.read().w.order, result.order);
  assert.equal(result.people.find((p) => p.id === result.winner)?.crowns, 2);
  await send(guest.remote, { type: 'start' });
  assert.equal(host.read().w.phase, 'end');
  await send(host.remote, { type: 'start' });
  assert.deepEqual(host.read(), guest.read());
  assert.equal(guest.read().w.phase, 'ready');
  assert.equal(guest.read().w.round, 1);
  assert.deepEqual(guest.read().w.order, []);
  assert.deepEqual(guest.read().w.finalSeeds, []);
  assert(!result.route.includes(guest.read().w.route[0]));
  assert.equal(guest.read().w.people.filter((p) => !p.bot).length, 2);
  room.close();
});
