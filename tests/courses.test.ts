import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  course,
  drawRoute,
  finals,
  races,
  beltSpeed,
  shuttleX,
  gateX,
  surge,
  gridIndex,
  sinkTime,
  tileSide
} from '../src/game/courses.ts';
import {
  nextRound,
  player,
  world,
  surface,
  move,
  idle,
  tick,
  quota,
  C,
  respawnS,
  lines
} from '../src/game/sim.ts';

function stage(id: number, r = 1) {
  const w = world();
  w.route[r - 1] = id;
  w.people = Array.from({ length: [0, 16, 10, 6, 4][r] }, (_, i) =>
    player(-i - 1, 'p' + i, i, true)
  );
  nextRound(w, r);
  w.phase = 'run';
  w.timer = 90;
  return w;
}

test('all 240 routes are reachable and a rematch starts with a fresh race', () => {
  const routes = new Set();
  for (let a = 0; a < 6; a++)
    for (let b = 0; b < 5; b++)
      for (let c = 0; c < 4; c++)
        for (let d = 0; d < 2; d++) {
          const u = [
            (a + 0.5) / 6,
            (b + 0.5) / 5,
            (c + 0.5) / 4,
            (d + 0.5) / 2
          ];
          const map = drawRoute([], () => u.shift()!);
          assert.equal(new Set(map).size, 4);
          assert(map.slice(0, 3).every((id) => races.includes(id)));
          assert(finals.includes(map[3]));
          routes.add(map.join());
          const replay = drawRoute(map);
          assert(!map.includes(replay[0]));
          assert.equal(new Set(replay).size, 4);
        }
  assert.equal(routes.size, 240);
});

test('all race orders use the right start, checkpoints and per-round quotas', () => {
  for (const id of races)
    for (const round of [1, 2, 3]) {
      const w = stage(id, round);
      assert.equal(course(w), id);
      assert.equal(quota(w), [0, 10, 6, 4][round]);
      assert.equal(
        new Set(w.people.map((p) => [p.x, p.s].join())).size,
        w.people.length
      );
      for (const p of w.people) assert.ok(surface(w, p.x, p.s)[0] >= 0);
      const p = w.people[0];
      for (let cp = 1; cp <= 3; cp++) {
        Object.assign(p, { cp, respawn: 0.001 });
        move(w, p, idle(), C.dt / 2);
        assert.ok(p.ground >= 0);
        assert.equal(p.s, respawnS(id, cp));
      }
    }
});

test('belts push grounded runners, a closed press hits and the gap has no floor', () => {
  const w = stage(5),
    p = w.people[0],
    dt = C.dt / 2;
  Object.assign(p, { x: 0, s: 9 });
  move(w, p, idle(), dt);
  assert.equal(p.x, beltSpeed(0) * dt);
  Object.assign(p, { s: 14, x: 0 });
  w.t = 2.45;
  move(w, p, idle(), dt);
  assert.ok(p.stun > 0);
  assert.equal(surface(w, 0, 21)[0], -1);
});
test('an ice gate rejects a missed opening and admits a centred runner', () => {
  const w = stage(6),
    p = w.people[0];
  Object.assign(p, { x: 3, s: 11.4, vs: 7 });
  move(w, p, { ...idle(), s: 1 }, C.dt / 2);
  assert.ok(p.stun > 0 && p.vs < 0);
  const b = w.people[1];
  Object.assign(b, { x: gateX(0, w.t), s: 11.4, vs: 7 });
  move(w, b, { ...idle(), s: 1 }, C.dt / 2);
  assert.ok(b.stun === 0 && b.s > 11.4);
});
test('moving cars carry their riders and red lasers cause knockback', () => {
  const w = stage(7),
    p = w.people[0];
  w.t = 1;
  Object.assign(p, { x: shuttleX(0, 1 - C.dt / 2), s: 10, ground: 1 });
  move(w, p, idle(), C.dt / 2);
  assert.ok(Math.abs(p.x - shuttleX(0, 1)) < 1e-6);
  Object.assign(p, { x: 0, s: 38, ground: 0 });
  move(w, p, idle(), C.dt / 2);
  assert.ok(p.stun > 0);
});
test('marked tiles drop on time and a jump clears the neon wave', () => {
  const w = stage(8, 4),
    x = 3 * tileSide;
  const t = sinkTime(gridIndex(x, 0), w);
  w.t = t - 0.01;
  assert.ok(surface(w, x, 0)[0] >= 0);
  w.t = t;
  assert.equal(surface(w, x, 0)[0], -1);
  w.t = 1.55;
  const wave = surge(w);
  for (const high of [false, true]) {
    const p = player(1, 'A', 0);
    p[wave.axis] = wave.pos;
    if (high) {
      p.ground = -1;
      p.y = 1.4;
    }
    move(w, p, idle(), C.dt / 2);
    assert.equal(p.stun > 0, !high);
  }
});
test('all new stages play through together with physical finishes and a two-win champion', () => {
  const w = stage(5);
  const route = (w.route = [5, 6, 7, 8]);
  let round = 0;
  for (let n = 0; n < 30 * 260; n++) {
    tick(w, new Map());
    assert.deepEqual(w.route, route);
    if (w.phase === 'score' && round !== w.round) {
      round = w.round;
      assert.equal(w.order.length, quota(w));
      assert(
        w.people
          .filter((p) => p.rank)
          .every((p) => p.cp === 3 && p.s >= lines[course(w)])
      );
    }
    if (w.phase === 'end') break;
  }
  assert.equal(round, 3);
  assert.equal(w.phase, 'end');
  assert.equal(w.people.find((p) => p.id === w.winner)?.crowns, 2);
});
