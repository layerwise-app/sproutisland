import { readMove } from '../src/game/moves.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  assignSeat,
  nickname,
  drawNickname,
  fillBots,
  runnerName
} from '../src/game/names.ts';
import { prediction } from '../src/game/prediction.ts';
import {
  world,
  player,
  nextRound,
  colors,
  idle,
  tick
} from '../src/game/sim.ts';
import { renderScale } from '../src/game/resolution.ts';

test('the room assigns distinct bilingual names, retains them and draws a fresh roster', () => {
  const roster = (r: number) => {
    const w = world();
    w.people = [player(1, 'Mochi', 0), player(2, '小土豆', 1)];
    fillBots(w.people, () => r);
    return w;
  };
  const w = roster(0.41);
  for (const en of [true, false]) {
    const names = w.people.map((p) => runnerName(p, en));
    assert.equal(new Set(names).size, 16);
    assert(!names.some((n) => /\d/.test(n)));
  }
  const names = w.people.map((p) => p.name);
  for (let r = 1; r <= 4; r++) {
    nextRound(w, r);
    assert.deepEqual(
      w.people.map((p) => p.name),
      names
    );
  }
  assert.notDeepEqual(
    roster(0.12).people.map((p) => p.name),
    names
  );
});
test('retina renders at full size, with a bounded supersampling option', () => {
  assert.equal(renderScale(1440, 900, 2, 'high'), 2);
  assert.equal(renderScale(1440, 900, 2, 'performance'), 1);
  assert.equal(renderScale(1440, 900, 2, 'ultra'), 2.7);
  assert.equal(renderScale(1920, 1080, 2, 'high'), 2);
  assert(renderScale(3840, 2160, 3, 'high') <= 1);
});

test('random nickname pool and conflicting seat requests', () => {
  for (const en of [false, true]) {
    const pool = Array.from({ length: 256 }, (_, i) => nickname(en, i));
    assert.equal(new Set(pool).size, 256);
    for (let i = 0; i < 256; i++) {
      assert.notEqual(drawNickname(i), i);
      assert.ok(pool[i].length <= 12);
    }
  }
  const seats = [];
  for (let id = 1; id <= 16; id++) {
    const p = assignSeat(seats, { name: 'Sprout', color: 3 });
    seats.push(player(id, p.name, p.color));
  }
  assert.equal(new Set(seats.map((p) => p.name)).size, 16);
  assert.equal(new Set(seats.map((p) => colors[p.color])).size, 16);
  const humans = seats.slice(0, 2);
  fillBots(humans);
  assert.equal(new Set(humans.map((p) => colors[p.color])).size, 16);
});
test('predict through the last finish without rewinding or deciding the result', () => {
  const w = world();
  w.people = [player(1, 'Alpha', 0)];
  fillBots(w.people);
  nextRound(w, 1);
  w.phase = 'run';
  w.timer = 18;
  for (const p of w.people.slice(1, 10)) p.rank = w.order.push(p.id);
  Object.assign(w.people[0], { s: 101.81, x: 0, ground: 22, cp: 3, vs: 7.6 });
  const snapshot = structuredClone(w);
  const queue = [{ ...idle(), seq: 1, s: 1 }];
  const project = prediction(1);
  const frame = project(w, queue, 0);
  assert.equal(frame.people[0].rank, 10);
  assert.equal(frame.phase, 'run');
  queue.push({ ...idle(), seq: 2, s: 1 });
  const next = project(w, queue, 0);
  assert.equal(next.people[0].rank, 10);
  assert.ok(next.people[0].s >= 102);
  assert.deepEqual(w, snapshot);
  tick(w, new Map([[1, queue[0]]]));
  assert.equal(w.phase, 'score');
  assert.equal(project(w, queue, 0), w);
});
test('an unacknowledged jump stays in flight across snapshots', () => {
  const w = world();
  w.people = [player(1, 'Alpha', 0), player(2, 'Beta', 1)];
  nextRound(w, 4);
  w.phase = 'run';
  const project = prediction(1);
  const q = Array.from({ length: 9 }, (_, i) => ({
    ...idle(),
    seq: i + 1,
    j: i === 0
  }));
  const first = project(w, q.slice(0, 3), 0).people[0].y;
  const next = project(w, q, 0).people[0].y;
  assert.ok(first > 0 && next > first);
  assert.equal(q[0].j, true);
  assert.equal(project(structuredClone(w), q, 0).people[0].y, next);
  for (const move of q.slice(0, 4)) tick(w, new Map([[1, { ...move }]]));
  assert.equal(project(w, q.slice(4), 0).people[0].y, next);
});

test('a full sliding window continues through a jump without restarting from stale poses', () => {
  const w = world();
  w.people = [player(1, 'Alpha', 0), player(2, 'Beta', 1)];
  nextRound(w, 4);
  w.phase = 'run';
  const project = prediction(1);
  const queue = Array.from({ length: 32 }, (_, i) => ({
    ...idle(),
    seq: i + 1
  }));
  const start = project(w, queue, 0).t;
  for (let i = 0; i < 8; i++) {
    queue.shift();
    queue.push({ ...idle(), seq: 33 + i, j: i === 0 });
    const frame = project(w, queue, 0);
    assert.ok(Math.abs(frame.t - start - (i + 1) / 30) < 1e-6);
  }
  assert.ok(project(w, queue, 0).people[0].y > 1);
  assert.equal(w.t, 0);
});
test('a delayed movement burst keeps each jump and dive once and bounds the backlog', () => {
  const item = {
    seq: 36,
    moves: Array.from({ length: 32 }, (_, i) => [
      0,
      1000,
      i === 5 ? 2 : i === 9 ? 4 : 0
    ])
  };
  const a = readMove(item, 4, 2)!;
  assert.equal(a.seq, 10);
  assert.ok(a.j && !a.d);
  const b = readMove(item, a.seq, 1)!;
  assert.equal(b.seq, 14);
  assert.ok(!b.j && b.d);
  const c = readMove(item, b.seq, 1)!;
  assert.equal(c.seq, 33);
  assert.ok(!c.j && !c.d);
  assert.equal(readMove(item, 36, 1), undefined);
  assert.equal(readMove(item, 4, 32)?.seq, 5);
  assert.equal(readMove({ seq: 36, moves: [] }, 36, 1), undefined);
});
