import { networkInterfaces } from 'node:os';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const root = process.env.GAME_URL || 'http://127.0.0.1:52061/';
const release = process.argv.includes('--release');
// Both Chrome processes run here. Resolve incoming .local host candidates
// in the fixture when multicast DNS isn't available on the test machine.
// By default ICE discovery is left entirely to the browser.
const address = !process.argv.includes('--local')
  ? undefined
  : Object.values(networkInterfaces())
      .flat()
      .find(
        (entry) =>
          entry?.family === 'IPv4' &&
          !entry.internal &&
          /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(entry.address)
      )?.address;
const transport = [];
const browsers = [],
  pages = [],
  state = [],
  history = [new Map(), new Map()];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 16000) {
  const end = Date.now() + ms;
  while (!fn()) {
    if (Date.now() > end) throw new Error('timeout ' + fn);
    await wait(12);
  }
}
const screenshot = async (name, i = 0) =>
  pages[i].screenshot({
    path: (process.env.SHOTS || 'screenshots/') + name + '.jpg',
    quality: 94
  });
const open = async (i) => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  browsers.push(b);
  const p = await b.newPage({
    locale: release && !i ? 'en-US' : 'zh-CN',
    deviceScaleFactor: Number(process.env.GAME_DPR || 1),
    viewport: { width: 1440, height: 900 }
  });
  pages[i] = p;
  const loaded = new Set();
  p.on('response', (r) => {
    if (r.url().includes('/sfx/') && r.ok()) {
      loaded.add(r.url());
      if (loaded.size === 17) console.log(i, 'all 17 sounds loaded');
    }
  });
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') console.log('error', m.text().slice(0, 155));
  });
  function receive(msg, via) {
    const { w } = msg;
    if (!w) return;
    if (transport[i] !== via) console.log(i, (transport[i] = via));
    const key = w.round + ' ' + w.phase;
    if (i === 0 && state[i]?.phase !== w.phase)
      console.log(key, w.people.length, w.t, w.order);
    if (w.phase === 'run') history[i].set(w.round + '-' + w.t, w);
    state[i] = w;
  }
  await p.exposeFunction('observeFrame', (frame) =>
    receive(frame, i ? 'WebRTC' : 'host')
  );
  await p.addInitScript((localAddress) => {
    if (localAddress) {
      const add = RTCPeerConnection.prototype.addIceCandidate;
      RTCPeerConnection.prototype.addIceCandidate = function (candidate) {
        if (candidate?.candidate?.includes(' typ host ')) {
          const data = candidate.toJSON?.() ?? { ...candidate };
          data.candidate = data.candidate.replace(
            / [a-z0-9-]+\.local /i,
            ' ' + localAddress + ' '
          );
          return add.call(this, data);
        }
        return add.call(this, candidate);
      };
    }

    window.addEventListener('sprout-frame', (event) =>
      window.observeFrame(event.detail)
    );
  }, address);
  await p.goto(root + (i ? '?webgl&stats' : '?stats'));
  await p.waitForSelector('canvas[data-fps]', { timeout: 30000 });
  console.log(i, await p.locator('canvas').getAttribute('data-backend'));
};
const key = (i, k, on) => pages[i].keyboard[on ? 'down' : 'up'](k);
const t = () => state[0]?.t || 0;
const at = (n) => until(() => t() >= n);
const who = (i) => state[0].people[i];
import { road, fruit, botInput } from '../src/game/sim.ts';
const held = [{}, {}];
async function steer(i, dir) {
  for (const [k, on] of Object.entries(dir))
    if (!!held[i][k] !== !!on) {
      held[i][k] = !!on;
      await key(i, k, on);
    }
}
async function drive(i, round) {
  const map = state[i].route[round - 1];
  let prev,
    step = 0;
  const deadline = Date.now() + 135000;
  while (state[i].phase === 'run' && state[i].round === round) {
    if (Date.now() > deadline)
      throw new Error('No round transition for player ' + (i + 1));
    let yaw = 0,
      w = state[i],
      p = w.people.find((a) => a.id === i + 1);
    if (!p || p.out || p.rank) break;
    if (release) {
      // React to the same predicted motion the player sees on screen.
      const { runner: sample, yaw: angle } = await pages[i].evaluate(
        () => document.querySelector('canvas').dataset
      );
      yaw = Number(angle) || 0;
      const frame = sample && JSON.parse(sample);
      if (frame?.r === round) {
        p = frame.p;
        w = { ...w, t: frame.t };
      }
    }
    if (prev === w.t) {
      await wait(9);
      continue;
    }
    prev = w.t;
    let x = 0,
      s = 1,
      j = false;
    if (map === 1 && p.cp >= 2) {
      const go = botInput(w, p);
      x = go.x;
      s = go.s;
      j = go.j || go.g;
    } else if (map === 1) {
      if (!p.cp) {
        x = -3.6 - p.x;
        j = (p.gmap === 3 && p.s > 16.4) || (p.gmap === 0 && p.s > 2.93);
      } else {
        if (p.gmap === 1) step = 0;
        if (p.ground >= 7) step = p.ground - 6;
        const target = [31.6, 36.2, 40.8, 45.4, 52][step];
        x = (step < 2 ? -0.64 : 0.4) - p.x;
        if (p.gmap === 1 && Math.abs(x) > 1.13) s = 0.04;
        else if (p.gmap === 1 && p.s < 25.58) s = 1;
        else {
          j = p.ground >= 0 && p.ground !== 2;
          s = target - p.s - p.vs * 0.14;
        }
      }
      x -= p.vx * 0.14;
    } else if (map === 2) {
      const orange = fruit(w.t).find((a) => a.s >= p.s - 0.4 && a.s < p.s + 20);
      x = road(p.s + 2.9) + (orange?.gap ?? 0) - p.x - p.vx * 0.13;
      if ((p.s > 50 && p.s < 63) || p.s >= 102) {
        const go = botInput(w, p);
        x = go.x - p.vx * 0.18;
        j = go.j || go.g;
      }
    } else if (map === 3) {
      const go = botInput(w, p);
      x = go.x;
      s = go.s;
      if (p.gmap === 0 || p.gmap === 4) s = 1;
      j = go.j || go.g;
    } else if (map >= 5 && map <= 7) {
      const act = botInput(w, p);
      x = act.x;
      s = act.s;
      j = act.j || act.g;
    } else {
      const act = botInput(w, p);
      x = act.x - p.vx * 0.18;
      s = act.s - p.vs * 0.18;
      [x, s] = [
        x * Math.cos(yaw) - s * Math.sin(yaw),
        s * Math.cos(yaw) + x * Math.sin(yaw)
      ];
      j = act.j;
    }
    await steer(i, {
      w: s > 0.14,
      s: s < -0.48,
      a: x < -0.5,
      d: x > 0.5,
      Space: j
    });
  }
  await steer(i, { w: false, a: false, s: false, d: false, Space: false });
  const p = state[i].people.find((a) => a.id === i + 1);
  console.log(
    'player',
    i + 1,
    'round',
    round,
    'rank',
    p?.rank,
    'checkpoint',
    p?.cp,
    'best',
    p?.best,
    'time',
    state[i].t
  );
}

async function play() {
  await Promise.all([open(0), open(1)]);
  await screenshot('front');
  const [a, b] = pages;
  const initial = await a.locator('#nickname').inputValue();
  assert(initial);
  await a
    .locator(release ? '[title="Random nickname"]' : '[title="随机昵称"]')
    .click();
  assert.notEqual(await a.locator('#nickname').inputValue(), initial);
  await a.locator('.swatches button').nth(1).click();
  await a.getByText(release ? 'Create room' : '创建房间').click();
  const code = await a.locator('.room strong').innerText();

  console.log('room', code);
  await b.goto(root + '?webgl&stats&room=' + code);
  await b.locator('.dialog input').first().fill('晚风');
  await b.locator('.dialog [title=珊瑚橙]').click();
  await b.waitForSelector('canvas[data-fps]');
  await b.locator('.dialog button.cta').click();
  await b.waitForSelector('.room');
  assert.equal(await b.locator('.room strong').innerText(), code);
  await a.getByText(release ? 'Start race' : '开始比赛').click();
  await until(
    () => state.length === 2 && state.every((w) => w?.phase === 'run')
  );
  const route = state[0].route;
  console.log('route', route);
  assert.equal(new Set(route).size, 4);
  assert(route.slice(0, 3).every((id) => [1, 2, 3, 5, 6, 7].includes(id)));
  assert([4, 8].includes(route[3]));
  const entrants = state[0].people;
  assert.equal(new Set(entrants.map((p) => p.color)).size, 16);
  assert.equal(new Set(entrants.map((p) => p.name)).size, 16);
  function checkRoster() {
    for (const w of state) assert.deepEqual(w.route, route);
    for (const w of state)
      for (const p of w.people) {
        const original = entrants.find((a) => a.id === p.id);
        assert.equal(p.name, original.name);
        assert.equal(p.color, original.color);
      }
  }
  checkRoster();
  await Promise.all(
    pages.map((p) =>
      p.waitForSelector('.nameplates span:visible', { timeout: 3500 })
    )
  );
  console.log(
    'visible names',
    await Promise.all(
      pages.map((p) => p.locator('.nameplates span:visible').count())
    )
  );
  for (const page of pages) {
    assert.equal(await page.locator('.nameplates i').count(), 0);
    const plain = await page
      .locator('.nameplates span:visible')
      .first()
      .evaluate((el) => [
        getComputedStyle(el).backgroundColor,
        getComputedStyle(el).borderTopWidth
      ]);
    assert.deepEqual(plain, ['rgba(0, 0, 0, 0)', '0px']);
  }
  const botNames = (w) => w.people.filter((p) => p.bot).map((p) => p.name);
  const roster = botNames(state[0]);
  assert.equal(roster.length, 14);
  assert.equal(new Set(roster).size, 14);
  assert(roster.every((name) => name && !/\d/.test(name)));
  assert.deepEqual(botNames(state[1]), roster);
  console.log('identical names', roster.join(', '));
  if (release || route[0] !== 1) {
    const start = Promise.all([drive(0, 1), drive(1, 1)]);
    await screenshot('start');
    await until(
      () =>
        state[0].people.some((p) => p.cp >= 2) || state[0].phase === 'score',
      124000
    );
    await screenshot('harbor');
    await wait(3600);
    await screenshot('ferry');
    await start;
    for (const h of history)
      for (let i = 0; i < 2; i++)
        assert(
          [...h.values()].some(
            (w) =>
              w.people[i].s > 3 && w.people[i].ground < 0 && w.people[i].vy > 0
          )
        );
    console.log(
      'both saw both runners jumping',
      history.map((h) => h.size)
    );
  } else {
    await key(0, 'w', true);
    await until(() => who(0).s > 2.88);
    await key(0, 'Space', true);
    await wait(200);
    await key(0, 'Space', false);
    await until(() => who(0).s > 9);
    await key(1, 'w', true);
    await until(() => who(1).s > 2.86);
    await key(1, 'Space', true);
    await wait(200);
    await key(1, 'Space', false);
    await until(() => who(0).s > 15.27);
    await key(0, 'w', false);
    await until(() => who(1).s > 8.14);
    await key(1, 'w', false);
    await until(
      () => who(1).ground === 3 && who(0).ground === 3 && state[0].omega > 0.075
    );
    console.log(
      'before jump',
      t(),
      state[0].tilt,
      state[0].omega,
      who(0).s,
      who(1).s
    );
    await key(0, 'w', true);
    await key(0, 'Space', true);
    await wait(270);
    await screenshot('boost');
    await until(() => who(0).s >= 23 || who(0).respawn);
    await key(0, 'Space', false);
    await key(0, 'w', false);
    await wait(430);
    await screenshot('lagoon');
    console.log('after jump', t(), who(0).s, who(1).s);
    await wait(500);
    const last = [...history[0]].filter(([k]) => history[1].has(k));
    assert.ok(history.every((h) => h.size > 10));
    assert.ok(last.length > 10);
    for (const [k, w] of last) assert.deepEqual(w, history[1].get(k));
    console.log(
      'identical',
      last.length,
      'max boost',
      Math.max(...[...history[0].values()].map((w) => w.people[0].boost))
    );
    if (process.argv.includes('--short')) return;
    assert(who(0).cp);
    assert([...history[0].values()].some((w) => w.people[0].boost > 0));
    // Drive only through keyboard input. The frame listener observes authoritative snapshots.
    await Promise.all([drive(0, 1), drive(1, 1)]);
    const id = state[1].people[1].id;
    if (state[0].phase === 'run') {
      if (await b.locator('[title="下一位"]').count()) {
        const before = await b.locator('.status').innerText();
        await b.locator('[title="下一位"]').click();
        await b.waitForFunction(
          (prev) => document.querySelector('.status')?.innerText !== prev,
          before,
          { timeout: 2000 }
        );
        assert.notEqual(await b.locator('.status').innerText(), before);
      }
      await b.reload();
      await b.waitForSelector('canvas[data-fps]');
      await until(() => state[1].people.some((p) => p.id === id));
      assert.equal(state[1].people[1].id, id);
      assert.equal(await b.locator('.room').count(), 0);
      console.log(
        'reconnected',
        state[1].t,
        'fps',
        await a.locator('canvas').getAttribute('data-fps')
      );
    }
  }
  await until(() => state[0].phase === 'score', 126000);
  for (let r = 1; r <= 3; r++) {
    await until(() => state[1].phase === 'score', 126000);
    const n = [16, 10, 6, 4][r];
    assert.equal(state[0].order.length, n);
    assert.deepEqual(state[0].order, state[1].order);
    await until(() =>
      state.every((w) => w.phase === 'run' && w.round === r + 1)
    );
    assert.equal(state[0].people.length, n);
    checkRoster();
    for (const w of state)
      assert(botNames(w).every((name) => roster.includes(name)));
    const driving = Promise.all([drive(0, r + 1), drive(1, r + 1)]);
    await wait(1500);
    await screenshot(r === 1 ? 'orchard' : r === 2 ? 'clouds' : 'bloom');
    await screenshot('fallback-' + r, 1);
    if (await b.locator('[title="下一位"]').count()) {
      const from = await b.locator('.status').innerText();
      await b.locator('[title="下一位"]').click();
      await wait(340);
      console.log('spectate', from, await b.locator('.status').innerText());
    }
    await wait(890);
    await screenshot(r === 1 ? 'oranges' : r === 2 ? 'drums' : 'drop');
    console.log(
      'fps',
      await a.locator('canvas').getAttribute('data-fps'),
      await b.locator('canvas').getAttribute('data-fps')
    );
    if (route[r] === 2) {
      const shots = [
        [15, 'citrus'],
        [39, 'valley'],
        [48, 'windmill'],
        [54, 'crossing'],
        [105, 'apples'],
        [122, 'ravine'],
        [164, 'pass']
      ];
      while (shots.length && state[0].phase === 'run') {
        const p = state[0].people.find((a) => !a.rank && !a.out);
        if (p?.s >= shots[0][0]) await screenshot(shots.shift()[1]);
        await wait(45);
      }
    }
    if (route[r] === 3) {
      await until(
        () =>
          state[0].people.some((p) => p.cp === 2) || state[0].phase === 'score',
        125000
      );
      await wait(2600);
      await screenshot('crosswind');
      await wait(3500);
      await screenshot('rainbow');
    }
    if (r === 3) {
      await a.mouse.move(428, 372);
      await a.mouse.wheel(0, -170);
      await wait(450);
      await screenshot('zoom');
      await a.mouse.wheel(0, 170);
      await wait(3800);
      await screenshot('twins');
    }
    await driving;
    if (r < 3) await until(() => state[0].phase === 'score', 126000);
  }
  await until(() => state.every((w) => w.duel), 120000);
  await screenshot('duel');
  let lastScore = -1;
  while (state[0].phase !== 'end') {
    await until(() => state[0].phase === 'run' || state[0].phase === 'end');
    if (state[0].phase === 'end') break;
    const score = state[0].people.reduce((n, p) => n + p.crowns, 0);
    if (score !== lastScore) {
      lastScore = score;
      const pair = Promise.all([drive(0, 4), drive(1, 4)]);
      await wait(2110);
      await screenshot('pulse-' + score);
      await pair;
    }
    await until(() => state[0].phase !== 'run', 120000);
  }
  await until(() => state.every((s) => s.phase === 'end'), 120000);
  for (const w of state)
    assert.equal(w.people.find((p) => p.id === w.winner).crowns, 2);
  checkRoster();
  assert.equal(state[0].winner, state[1].winner);
  console.log('champion', state[1].winner);
  await wait(850);
  await screenshot('winner');
  await a.getByText(release ? 'Play again' : '再来一局').click();
  await until(() => state.every((s) => s.phase === 'ready' && s.round === 1));
  assert.equal(state[0].people.filter((p) => !p.bot).length, 2);
  assert.equal(new Set(state[0].people.map((p) => p.color)).size, 16);
  assert.notDeepEqual(botNames(state[0]), roster);
  assert.deepEqual(botNames(state[1]), botNames(state[0]));
  assert.deepEqual(state[0].route, state[1].route);
  assert(!route.includes(state[0].route[0]));
  console.log('new route', state[0].route);
  console.log('rematch', code, 'new roster', botNames(state[0]).join(', '));
}
async function controls() {
  await open(0);
  const p = pages[0];
  await p.getByText('创建房间').click();
  await p.getByText('开始比赛').click();
  await until(() => state[0]?.phase === 'run');
  const first = state[0].route[0];
  if (first !== 1) {
    await p.keyboard.press('Space');
    await until(() => who(0).ground < 0 && who(0).vy > 0);
    await key(0, 'Space', true);
    await until(() => who(0).flying);
    await p.keyboard.press('Shift');
    await until(() => who(0).used);
    await key(0, 'Space', false);
    await until(() => who(0).slide > 0);
    console.log('browser controls passed', first);
    return;
  }
  await key(0, 'w', true);
  await until(() => who(0).s > 2.88);
  await key(0, 'Space', true);
  await until(() => who(0).flying, 3000);
  await key(0, 'Shift', true);
  await wait(45);
  await key(0, 'Shift', false);
  await key(0, 'w', false);
  await until(() => who(0).used, 1500);
  assert(!who(0).flying);
  await key(0, 'd', true);
  await key(0, 'Shift', true);
  await key(0, 'Shift', false);
  await wait(57);
  assert(who(0).vx === 0);
  await key(0, 'Space', false);
  await until(() => who(0).slide > 0);
  const slide = t();
  await p.keyboard.press('Space');
  await at(slide + 0.36);
  assert(who(0).slide > 0 && who(0).ground === 3 && who(0).vx === 0);
  await at(slide + 0.57);
  await p.keyboard.press('Space');
  await until(() => who(0).vy > 2);
  await key(0, 'd', false);
  await key(0, 'a', true);
  await until(() => who(0).respawn > 0, 5000);
  await key(0, 'a', false);
  await until(() => who(0).respawn === 0);
  await p.keyboard.press('Space');
  await until(() => who(0).vy > 0);
  console.log(
    'browser controls passed',
    await p.evaluate(async () => ({
      renderer: document.querySelector('canvas')?.dataset.backend,
      chrome: navigator.userAgent,
      adapter: (await navigator.gpu?.requestAdapter())?.info?.architecture
    }))
  );
}
try {
  await (process.argv.includes('--controls') ? controls() : play());
} finally {
  await Promise.all(browsers.map((b) => b.close()));
}
