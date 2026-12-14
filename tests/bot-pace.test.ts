import assert from 'node:assert/strict';
import test from 'node:test';
import { finals, races, surge } from '../src/game/courses.ts';
import {
  botInput,
  idle,
  lines,
  nextRound,
  player,
  tick,
  world
} from '../src/game/sim.ts';

function soloRoom(map: number) {
  const w = world();
  w.route[0] = map;
  w.people = Array.from({ length: 16 }, (_, i) =>
    player(i ? -i - 1 : 1, 'runner', i, i > 0)
  );
  nextRound(w, 1);
  return w;
}

test('a human gets a head start while bots react at different times', () => {
  const w = soloRoom(5);
  w.phase = 'run';
  w.timer = 90;
  const [human, ...bots] = w.people;
  const input = new Map([[human.id, { ...idle(), s: 1 }]]);
  for (let n = 0; n < 9; n++) tick(w, input);
  assert.ok(human.s > 2);
  assert.ok(bots.some((p) => p.vs === 0));
  assert.ok(bots.some((p) => p.vs > 0));
  assert.ok(bots.every((p) => p.vs < human.vs));
});

test('all six opening races leave time to recover and still fill the quota on foot', () => {
  for (const map of races) {
    const w = soloRoom(map);
    for (let n = 0; n < 3000 && w.phase !== 'score'; n++) tick(w, new Map());
    assert.equal(w.phase, 'score');
    assert.ok(w.t >= 32 && w.t < 90, 'course ' + map + ' filled at ' + w.t);
    assert.equal(
      w.people.filter((p) => p.rank && p.cp === 3 && p.s >= lines[map]).length,
      10
    );
  }
});

test('finalists vary in dodge timing and replay the same decisions from a snapshot', () => {
  for (const map of finals) {
    const w = world();
    w.phase = 'run';
    w.round = 4;
    w.route[3] = map;
    w.t = 1;
    w.people = Array.from({ length: 4 }, (_, i) => {
      const p = player(-i - 2, 'runner', i, true);
      if (map === 4) {
        p.x = 6 * Math.sin(w.bar + 0.2);
        p.s = 6 * Math.cos(w.bar + 0.2);
      } else {
        const wave = surge(w);
        p[wave.axis] = wave.pos + wave.sign * wave.speed * 0.22;
      }
      return p;
    });
    const decisions = w.people.map((p) => botInput(w, p));
    assert.ok(decisions.some((i) => i.j));
    assert.ok(decisions.some((i) => !i.j));
    const copy = structuredClone(w);
    assert.deepEqual(
      copy.people.map((p) => botInput(copy, p)),
      decisions
    );
  }
});
