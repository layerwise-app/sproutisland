// Protocol integration only. Bundle the real client in isolation without
// starting a server, loading the game UI or modifying any running preview.
import { build } from 'vite';
import { chromium } from 'playwright-core';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir, networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const dir = await mkdtemp(join(tmpdir(), 'sprout-rtc-'));
const browsers = [];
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
console.log(address ? 'Local ICE resolution' : 'Browser ICE resolution');
try {
  await build({
    configFile: false,
    publicDir: false,
    base: './',
    logLevel: 'error',
    build: {
      outDir: dir,
      emptyOutDir: false,
      lib: {
        entry: 'src/game/client.ts',
        name: 'Sprout',
        fileName: () => 'net.js',
        formats: ['iife']
      }
    }
  });
  const html = join(dir, 'test.html');
  await writeFile(html, '<meta charset=utf-8><script src="net.js"></script>');
  async function open() {
    const browser = await chromium.launch({
      channel: 'chrome',
      headless: true
    });
    browsers.push(browser);
    const page = await browser.newPage();
    await page.addInitScript((localAddress) => {
      window.sent = 0;
      const send = RTCDataChannel.prototype.send;
      RTCDataChannel.prototype.send = function (data) {
        if (this.label === 'motion') window.sent++;
        return send.call(this, data);
      };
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
    }, address);
    page.on('pageerror', (e) => console.error(e.message));
    page.on('console', (m) => console.log(m.text().slice(0, 180)));
    await page.goto(pathToFileURL(html).href);
    return page;
  }
  const [host, guest] = await Promise.all([open(), open()]);
  async function enter(page, code = '', restore = false) {
    await page.evaluate(
      ({ code, restore }) => {
        window.samples = {};
        window.busy = true;
        window.game = Sprout.client(
          (frame) => {
            window.frame = frame;
            if (frame?.w.phase === 'run') window.samples[frame.w.t] = frame.w;
          },
          (note) => {
            if (note) console.log(note);
            window.note = note;
          },
          (busy) => {
            window.busy = busy;
          }
        );
        const saved = restore
          ? JSON.parse(sessionStorage.getItem('sprout'))
          : null;
        window.game.join('Sprout', code, saved?.token);
      },
      { code, restore }
    );
    await page.waitForFunction(() => window.frame || !window.busy, null, {
      timeout: 35000
    });
    return page.evaluate(() => window.frame?.code || window.note);
  }
  const code = await enter(host);
  assert.match(code, /^[A-Z0-9]{5}$/);
  assert.equal(await enter(guest, code), code);
  await host.waitForFunction(() => frame.seats.length === 2);
  await host.evaluate(() => game.send('start'));
  await guest.waitForFunction(() => frame.w.phase === 'run');
  await guest.evaluate(() => {
    const timer = setInterval(
      () => game.input({ x: 0, s: 1, j: false, g: false, d: false }),
      1000 / 30
    );
    setTimeout(() => clearInterval(timer), 1100);
  });
  await host.waitForFunction(() => frame.w.people[1].seq > 15, null, {
    timeout: 6000
  });
  const frames = await Promise.all(
    [host, guest].map((p) => p.evaluate(() => samples))
  );
  const keys = Object.keys(frames[0]).filter((k) => frames[1][k]);
  assert.ok(keys.length > 10);
  for (const k of keys) assert.deepEqual(frames[0][k], frames[1][k]);
  console.log(keys.length, 'matching frames, guest input confirmed');
  for (const page of [guest, host])
    assert.ok((await page.evaluate(() => sent)) > 10);
  await guest.reload();
  assert.equal(await enter(guest, code, true), code);
  assert.equal(await guest.evaluate(() => game.id), 2);
  await guest.waitForFunction(() => frame.w.t > 2);
  await host.evaluate(() => game.leave());
  await guest.waitForFunction(() => !frame && note, null, { timeout: 19000 });
  assert.equal(await guest.evaluate(() => note), '房主已离开，房间已解散');
  console.log('Seat restored, host exit confirmed.');
} finally {
  await Promise.all(browsers.map((b) => b.close()));
  await rm(dir, { recursive: true, force: true });
}
