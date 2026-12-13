import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fillBots, runnerName } from '../src/game/names.ts';
import { world, player, nextRound } from '../src/game/sim.ts';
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
