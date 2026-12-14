import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  C,
  cloudPath,
  collide,
  drumX,
  drumY,
  idle,
  player,
  surface,
  tick,
  world
} from '../src/game/sim.ts';

test('a running shoulder check transfers momentum without a stun or sideways drag', () => {
  const a = { ...player(1, 'A', 0), vx: 7.6, vs: 3 };
  const b = { ...player(2, 'B', 1), x: 1.2, vs: -1 };
  collide(a, b);
  assert.ok(b.x - a.x >= 1.31);
  assert.ok(b.vx >= a.vx && a.vx > 0);
  assert.equal(a.vx + b.vx, 7.6);
  assert.equal(a.vs, 3);
  assert.equal(b.vs, -1);
  assert.equal(b.stun, 0);
  assert.equal(b.bumps, 1);
  collide(a, b);
  assert.equal(b.bumps, 1);
});

test('players can jump over each other and pass eliminated or respawning runners', () => {
  for (const state of [
    { ground: -1, y: 1.3 },
    { out: true },
    { respawn: 0.5 },
    { rank: 1 }
  ]) {
    const pair = [player(1, 'A', 0), { ...player(2, 'B', 1), ...state }];
    const before = structuredClone(pair);
    collide(pair[0], pair[1]);
    assert.deepEqual(pair, before);
  }
});

test('a shove off the last sliver of a lily pad releases the rider in the same tick', () => {
  const w = world();
  w.phase = 'run';
  w.timer = 90;
  const edge = { ...player(2, 'B', 1), x: 6.06, s: 8.4, ground: 4 };
  const chaser = {
    ...player(1, 'A', 0),
    x: edge.x - 2 * C.bodyRadius - 0.18,
    s: 8.4,
    ground: 4,
    vx: C.speed
  };
  w.people = [chaser, edge];
  assert.equal(surface(w, edge.x, edge.s)[0], 4);
  tick(w, new Map([[1, { ...idle(), x: 1 }]]));
  assert.equal(surface(w, edge.x, edge.s)[0], -1);
  assert.equal(edge.ground, -1);
  for (let n = 0; n < 12; n++) tick(w, new Map());
  assert.ok(edge.respawn > 0);
});

test('sixteen runners crowding a moving drum separate and spill over its rim', () => {
  const w = world(),
    tile = 15;
  w.route[0] = 3;
  w.phase = 'run';
  w.timer = 90;
  const s = cloudPath[tile];
  w.people = Array.from({ length: 16 }, (_, i) => ({
    ...player(i + 1, 'runner', i),
    x: drumX(tile, 0) + 0.01 * Math.sin(i * 2.4),
    s: s + 0.01 * Math.cos(i * 2.4),
    y: drumY(tile, 0),
    ground: tile
  }));
  const preview = structuredClone(w);
  for (let j = 0; j < 24; j++) {
    const inputs = new Map(
      w.people.map((p) => [
        p.id,
        { ...idle(), x: drumX(tile, w.t) - p.x, s: s - p.s }
      ])
    );
    tick(preview, structuredClone(inputs), true);
    tick(w, inputs);
    assert.deepEqual(preview, w);
    const riders = w.people.filter((p) => p.ground === tile && !p.respawn);
    assert.ok(riders.length > 0 && riders.length < 16);
    for (const [i, p] of riders.entries()) {
      assert.equal(surface(w, p.x, p.s)[0], tile);
      for (const q of riders.slice(i + 1))
        assert.ok(Math.hypot(p.x - q.x, p.s - q.s) >= 1.31);
    }
  }
  assert.ok(w.people.some((p) => p.respawn > 0));
});

test('coincident spawns separate deterministically in two dimensions', () => {
  const w = world();
  w.phase = 'run';
  w.timer = 90;
  w.people = Array.from({ length: 16 }, (_, i) => player(i + 1, 'runner', i));
  const copy = structuredClone(w);
  tick(w, new Map());
  tick(copy, new Map());
  assert.deepEqual(w, copy);
  for (const [i, p] of w.people.entries()) {
    assert.equal(p.ground, 0);
    for (const q of w.people.slice(i + 1))
      assert.ok(Math.hypot(p.x - q.x, p.s - q.s) >= 1.31);
  }
});
