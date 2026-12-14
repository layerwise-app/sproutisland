import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  world,
  boatX,
  drumY,
  pulse,
  pendulum,
  road,
  trenches,
  player,
  tick,
  idle,
  surface,
  move,
  machines,
  finish,
  nextRound,
  hit,
  collide,
  C,
  hill,
  dropOrder,
  drumX,
  warning,
  resolveFinal,
  fruit
} from '../src/game/sim.ts';
const h = C.dt / 2;
function scene(round = 1) {
  const w = world(),
    p = player(1, 'A', 0);
  w.people = [p];
  w.round = round;
  w.phase = 'run';
  w.timer = 90;
  const run = (n = 1, keys = {}) => {
    for (let j = 0; j < n; j++) {
      machines(w, h);
      move(w, p, { ...idle(), ...keys }, h);
    }
  };
  return { w, p, run };
}
test('jump, glide, one dive, prone lock and recovery', () => {
  const { p, run } = scene();
  p.s = 1.5;
  p.x = -3.5;
  p.vs = C.speed;
  run(1, { j: true, s: 1 });
  run(25, { g: true, s: 1 });
  assert(p.flying);
  run(1, { d: true, s: 1 });
  assert(p.used && !p.flying);
  run(1, { d: true, x: 1, g: true });
  assert(p.vs === C.dive && !p.flying);
  for (let k = 0; k < 50 && p.ground < 0; k++) run();
  assert.equal(p.slide, 0.5);
  assert(p.s > 7.5);
  run(29, { j: true, d: true, x: 1 });
  assert.equal(p.vx, 0);
  assert.equal(p.vy, 0);
  run(3, { j: true });
  assert(p.vy > 0);
});
test('impact, protected period and falling cannot refill dive', () => {
  const { p, run } = scene();
  p.ground = -1;
  p.y = 2;
  p.used = true;
  p.dive = 0.27;
  const b = { ...p, id: 2, x: 0.8, dive: 0 };
  collide(p, b);
  assert(b.stun);
  hit(b, 22, 22, 22, 0.9);
  assert(b.vx < 10);
  hit(p, 0, 0, 3, 0.1);
  run(12, { g: true, d: true, x: 1 });
  assert.equal(p.dive, 0);
  assert(p.used && !p.flying);
  p.x = 30;
  run(120);
  assert.equal(p.ground, 0);
  assert(!p.used && !p.stun && !p.respawn);
  run(1, { j: true });
  assert(p.vy > 0);
});
test('platform pressure, timed sink, shared boost', () => {
  const { w, p, run } = scene();
  Object.assign(p, { x: 4, s: 8.4, ground: 4 });
  run(1);
  const start = w.pads[0];
  run(53);
  assert.equal(start, w.pads[0]);
  assert.equal(p.y, 0);
  run(21);
  assert.equal(surface(w, 4, 8.4)[0], -1);
  run(115);
  assert.equal(surface(w, 4, 8.4)[0], -1);
  run(22);
  assert.equal(surface(w, 4, 8.4)[1], 0);
  Object.assign(p, { x: -4, s: 16, ground: 3 });
  w.people.push({ ...p, id: 2, s: 8 });
  run(6);
  run(1, { j: true });
  assert(p.boost > 0);
});
test('mandatory checkpoint, respawn and tiebreaks, quota cannot overflow', () => {
  const { w, p, run } = scene();
  p.s = 51;
  tick(w, new Map());
  assert.equal(p.rank, 0);
  p.s = 24;
  run();
  assert.equal(p.cp, 1);
  p.y = -3;
  p.ground = -1;
  p.s = 40;
  run(60);
  assert.equal(p.s, 25);
  p.s = 51;
  tick(w, new Map());
  assert.equal(p.rank, 0);
  assert.equal(p.cp, 2);
  p.s = 74;
  p.x = 3;
  tick(w, new Map());
  assert.equal(p.cp, 3);
  p.s = 102;
  tick(w, new Map());
  assert.equal(p.rank, 1);
  w.people.push(
    ...Array.from({ length: 15 }, (_, k) => ({
      ...player(2 + k, '', 0),
      cp: k === 0 ? 0 : 1,
      best: k === 0 ? 52 : 30,
      at: 15 - k
    }))
  );
  finish(w);
  assert.equal(w.order.length, 10);
  assert(!w.order.includes(2));
  assert.equal(w.order[1], 16);
  nextRound(w, 2);
  assert.equal(w.people.length, 10);
  finish(w);
  assert.equal(w.order.length, 6);
});
test('alternating lanes, uphill running, fan landing and failed approach', () => {
  assert.notEqual(fruit(0.1)[0].gap, fruit(4.1)[0].gap);
  for (const x of [9.3, 7.2]) {
    const { p, run } = scene(2);
    Object.assign(p, { x, s: 44, y: hill(44), vs: C.speed });
    run(1, { j: true, g: true, s: 1 });
    run(55, { g: true, s: 1 });
    run(38, { s: 1 });
    if (x === 9.3) {
      assert(p.shortcut);
      run(90, { s: 1 });
      assert(p.s > 73);
    } else {
      assert(p.slip);
      run(70);
      assert(p.s < 51 && !p.slip);
    }
  }
});
test('warning chain, removal, gust pause, adjacent last pair', () => {
  const { w } = scene(4);
  const advance = (n: number) => {
    for (let i = 0; i < n; i++) machines(w, h);
  };
  advance(120);
  assert.deepEqual(warning(w), [0, 11]);
  advance(90);
  assert.deepEqual(warning(w), [11]);
  assert.equal(surface(w, 0, 5)[0], -1);
  advance(90);
  assert.equal(w.dropped.length, 2);
  while (w.dropped.length < 6) advance(1);
  const { clock, bar } = w;
  advance(75);
  assert.equal(w.clock, clock);
  assert(w.bar > bar);
  advance(1250);
  assert.deepEqual(w.dropped, dropOrder.slice(0, 10));
  assert(w.tip > 0);
});
test('same-step elimination replays only tied players', () => {
  const { w, p } = scene(4);
  const b = player(2, 'B', 1),
    c = player(3, 'C', 2);
  w.people.push(b, c);
  c.out = true;
  p.y = b.y = -5;
  p.ground = b.ground = -1;
  tick(w, new Map());
  assert.equal(w.redo, 1);
  assert(!p.out && !b.out && c.out);
  assert.equal(w.dropped.length, 10);
  b.out = true;
  resolveFinal(w, [p, b]);
  assert.equal(w.winner, 1);
});
test('two idle humans and 14 bots complete the tournament using normal inputs', () => {
  const w = world();
  w.people = Array.from({ length: 16 }, (_, j) =>
    player(j < 2 ? j + 1 : -j - 1, '', 0, j >= 2)
  );
  nextRound(w, 1);
  const stages = [];
  for (let j = 0; j < 9000 && w.phase !== 'end'; j++) {
    const phase = w.phase;
    tick(w, new Map());
    if (phase === 'ready' && w.phase === 'run' && !w.duel)
      stages.push(w.people.length);
    if (phase === 'run' && w.phase === 'score') {
      assert(w.t < 89);
      assert(w.people.filter((p) => p.rank).every((p) => p.cp === 3));
    }
  }
  assert.deepEqual(stages, [16, 10, 6, 4]);
  assert(w.duel);
  assert.equal(w.people.find((p) => p.id === w.winner)?.crowns, 2);
  assert.equal(w.phase, 'end');
  assert.equal(w.order.length, 3);
  assert.equal(w.order[0], w.winner);
  assert.deepEqual(
    w.order.map((id) => w.people.find((p) => p.id === id)?.rank),
    [1, 2, 3]
  );
});
test('jump grace, released glide, and buffered landing', () => {
  const { p, run } = scene();
  p.x = 8.1;
  p.vx = 7.6;
  run(6, { x: 1 });
  assert.equal(p.ground, -1);
  run(1, { j: true });
  assert(p.vy > 9);
  p.x = 0;
  p.y = 0.52;
  p.vy = -6;
  run(1, { j: true });
  run(6);
  assert(p.vy > 8);
  run(25, { g: true });
  assert(p.flying);
  run(1);
  assert(!p.flying);
});
test('horizontal wave hits low but clears jump', () => {
  const { w, p, run } = scene();
  p.s = 36.2;
  p.x = 0;
  p.ground = 8;
  w.t = 2.78;
  run();
  assert(p.bumps === 1);
  Object.assign(p, { safe: 0, stun: 0, ground: -1, y: 1.4 });
  run();
  assert(!p.stun);
});
test('normal jump and dive have distinct flat-ground ranges', () => {
  const distances = [false, true].map((dive) => {
    const { p, run } = scene();
    p.s = -4;
    p.vs = C.speed;
    run(1, { s: 1, j: true });
    run(22, { s: 1 });
    run(1, { s: 1, d: dive });
    while (p.ground < 0) run(1, { s: 1 });
    return p.s + 4;
  });
  assert(distances[0] > 5.6 && distances[0] < 5.95);
  assert(distances[1] > distances[0] + 0.9 && distances[1] < 8.6);
});
test('mill trench has no ground, permits the shortcut, and returns fallen runners to checkpoint', () => {
  const { p, run, w } = scene(2);
  assert.equal(surface(w, 0, 60)[0], -1);
  assert.equal(surface(w, 9, 60)[0], 12);
  Object.assign(p, {
    s: 58.44,
    cp: 1,
    x: 0,
    y: hill(58.44),
    vs: C.speed,
    safe: 2
  });
  run(40, { s: 1 });
  assert(p.respawn > 0);
  run(60);
  assert.equal(p.s, 36);
  Object.assign(p, {
    s: 57.45,
    cp: 1,
    x: 0,
    y: hill(57.45),
    vs: C.speed,
    safe: 2
  });
  run(1, { s: 1, j: true });
  run(47, { s: 1 });
  assert(p.s > 61.5 && p.ground === 0);
});
test('bots keep moving between obstacles and finish both races', () => {
  for (const round of [1, 2]) {
    const w = world();
    w.people = Array.from({ length: round === 1 ? 16 : 10 }, (_, i) =>
      player(-1 - i, '', 0, true)
    );
    nextRound(w, round);
    const idleTime = new Map();
    for (let j = 0; j < 2900 && w.phase !== 'score'; j++) {
      tick(w, new Map());
      if (w.phase !== 'run') continue;
      for (const p of w.people) {
        const stationary =
          !p.out &&
          !p.rank &&
          !p.stun &&
          !p.respawn &&
          p.ground >= 0 &&
          Math.hypot(p.vx, p.vs) < 0.25;
        const count = stationary ? (idleTime.get(p.id) ?? 0) + 1 : 0;
        assert(count < 15);
        idleTime.set(p.id, count);
      }
    }
    assert(w.t < 89);
    assert.equal(w.order.length, round === 1 ? 10 : 6);
  }
});

test('cloud drums carry grounded runners, launch higher and respawn at the midair checkpoint', () => {
  const { w, p, run } = scene(3);
  Object.assign(p, { x: drumX(1, 0), s: 9, ground: 1 });
  run(35);
  assert(Math.abs(p.x - drumX(1, w.t)) < 0.001);
  assert.equal(p.ground, 1);
  Object.assign(p, { x: drumX(3, w.t), s: 21.4, ground: 3 });
  run(1, { j: true });
  assert(p.vy > C.jump);
  assert.equal(p.boost, C.spring);
  Object.assign(p, { x: 0, s: 32, y: 0, vy: 0, ground: 4 });
  run(1);
  assert.equal(p.cp, 1);
  Object.assign(p, { s: 38.2, ground: -1, y: -3 });
  run(1);
  assert(p.respawn > 0);
  run(50);
  assert.equal(p.s, 32);
  assert.equal(p.ground, 4);
});
test('cloud final deck requires the checkpoint and admits four runners', () => {
  const w = world();
  w.people = Array.from({ length: 6 }, (_, i) => player(i + 1, 'Runner', 0));
  nextRound(w, 3);
  w.phase = 'run';
  w.timer = 90;
  w.people.forEach((p, i) =>
    Object.assign(p, { s: 144.2, y: 3.6, cp: i ? 3 : 2, ground: 18 })
  );
  tick(w, new Map());
  assert.deepEqual(w.order, [2, 3, 4, 5]);
  assert.equal(w.people[0].out, true);
  assert.equal(w.people[5].out, true);
  assert.equal(w.phase, 'score');
});
test('opposite sweeper stays harmless during its warning and can be jumped', () => {
  const { w, p } = scene(4);
  Object.assign(w, { bar: 0, t: 5, fallAt: 5, dropped: [0, 11] });
  Object.assign(p, { s: -5, ground: 6 });
  move(w, p, idle(), h);
  assert.equal(p.bumps, 0);
  w.t += 1.36;
  Object.assign(p, { y: 1.3, ground: -1 });
  move(w, p, idle(), h);
  assert.equal(p.bumps, 0);
  Object.assign(p, { y: 0, ground: 6 });
  move(w, p, idle(), h);
  assert.equal(p.bumps, 1);
  assert(p.vs < 0);
});

test('ferry carries the rider, the oar strikes and the port checkpoint is retained', () => {
  const { w, p, run } = scene();
  Object.assign(p, { s: 61, cp: 2, x: boatX(0, 0, -1), ground: 12 });
  run(18);
  assert(Math.abs(p.x - boatX(0, w.t, -1)) < 0.0001);
  Object.assign(p, { s: 74, x: 2.9, ground: 11 });
  run();
  assert.equal(p.cp, 3);
  w.t = 0;
  Object.assign(p, { s: 77, x: 0, ground: 11 });
  run();
  assert(p.bumps > 0);
  Object.assign(p, { s: 80, y: -3, ground: -1 });
  run(54);
  assert.equal(p.s, 74);
  assert.equal(p.ground, 11);
});
test('three canyon gaps have no floor, pendulum strikes are timed and checkpoint three resets on the hill', () => {
  const { w, p, run } = scene(2);
  for (const s of trenches) {
    assert.equal(surface(w, road(s), s)[0], -1);
    assert.equal(surface(w, road(s - 2.1), s - 2.1)[0], 0);
  }
  Object.assign(p, { s: 113, y: hill(113), x: pendulum(0, 0).x, cp: 2 });
  run();
  assert(p.vx > 0 && p.stun > 0);
  Object.assign(p, {
    s: 154,
    y: hill(154),
    x: road(154),
    vx: 0,
    vy: 0,
    vs: 0,
    ground: 0
  });
  run(1);
  assert.equal(p.cp, 3);
  Object.assign(p, { s: 163, y: hill(163) - 3, ground: -1 });
  run(51);
  assert.equal(p.s, 154);
  assert.equal(p.y, hill(154));
});
test('elevators carry riders vertically and wind changes direction between decks', () => {
  const { w, p, run } = scene(3);
  Object.assign(p, { ground: 11, x: drumX(11, 0), s: 85.5, y: drumY(11, 0) });
  run(24);
  assert.equal(p.y, drumY(11, w.t));
  for (const s of [85, 121]) {
    Object.assign(p, { ground: -1, s, y: 5, x: 0, vy: 0 });
    run(10);
    assert(s === 85 ? p.x > 0 : p.x < 0);
  }
});
test('the duel excludes eliminated runners, pulse can be jumped and two wins are required', () => {
  const w = world();
  w.people = Array.from({ length: 4 }, (_, i) => player(i + 1, '', 0));
  w.order = [4, 1, 2, 3];
  nextRound(w, 4);
  const [a, b, c, d] = w.people;
  c.out = d.out = true;
  resolveFinal(w, w.people);
  assert(w.duel && c.out && d.out);
  w.phase = 'run';
  w.t = 2;
  Object.assign(a, { x: pulse(w), s: 0, y: 1.3, ground: -1 });
  move(w, a, idle(), h);
  assert(!a.stun);
  a.y = 0;
  move(w, a, idle(), h);
  assert(a.stun);
  b.out = true;
  resolveFinal(w, [a, b]);
  assert.equal(a.crowns, 1);
  assert.equal(w.phase, 'ready');
  assert(!b.out && c.out && d.out);
  w.phase = 'run';
  a.out = b.out = true;
  resolveFinal(w, [a, b]);
  assert.equal(a.crowns, 1);
  assert.equal(b.crowns, 0);
  w.phase = 'run';
  b.out = true;
  resolveFinal(w, [a, b]);
  assert.equal(w.phase, 'end');
  assert.equal(w.winner, a.id);
  assert.equal(a.crowns, 2);
  assert.deepEqual(w.order, [a.id, b.id, d.id]);
  assert.equal(c.rank, 0);
});

test('bronze goes to the last runner out before the duel, even after a replay', () => {
  for (const map of [4, 8]) {
    const w = world();
    w.route[3] = map;
    w.order = [1, 2, 3, -1];
    w.people = w.order.map((id, i) => player(id, '', i, id < 0));
    nextRound(w, 4);
    const [fourth, silver, bronze, gold] = w.people;
    fourth.out = true;
    assert.equal(resolveFinal(w, w.people), false);
    silver.out = bronze.out = true;
    resolveFinal(w, [silver, bronze, gold]);
    assert.equal(w.redo, 1);
    assert(!w.duel && fourth.out && !silver.out && !bronze.out);
    bronze.out = true;
    resolveFinal(w, [silver, bronze, gold]);
    assert(w.duel);
    for (const loser of [gold, silver, silver]) {
      w.phase = 'run';
      loser.out = true;
      resolveFinal(w, [silver, gold]);
    }
    assert.equal(w.phase, 'end');
    assert.deepEqual(w.order, [gold.id, silver.id, bronze.id]);
    assert.deepEqual(
      w.people.map((p) => p.rank),
      [0, 2, 3, 1]
    );
    assert.deepEqual([gold.crowns, silver.crowns], [2, 1]);
  }
});

test('a tied Neon Grid bot duel can finish and keeps its bronze medalist', () => {
  const w = world();
  w.route[3] = 8;
  w.people = [-5, -13, -1, -15].map((id, i) => player(id, '', i, true));
  nextRound(w, 4);
  const [a, b, bronze, fourth] = w.people;
  fourth.out = true;
  bronze.out = true;
  resolveFinal(w, [a, b, bronze]);
  for (let i = 0; i < 30 * 120 && w.phase !== 'end'; i++) tick(w, new Map());
  assert.ok(w.redo > 0);
  assert.equal(w.phase, 'end');
  assert.equal(w.order[2], bronze.id);
  assert.equal(Math.max(a.crowns, b.crowns), 2);
});
