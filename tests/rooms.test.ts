import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import { attach } from '../server/rooms.ts';
import type { Snapshot } from '../src/game/sim.ts';
import { setTimeout as delay } from 'node:timers/promises';

test(
  'real ws, authority, mid-round spectator, reconnect, contact and grace expiry',
  { timeout: 30000 },
  async (t) => {
    const server = createServer();
    attach(server);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const clients: WebSocket[] = [];
    t.after(() => {
      for (const c of clients) c.terminate();
      server.close();
    });
    async function connect(code = '', token = '') {
      const socket = new WebSocket(
        'ws://127.0.0.1:' +
          (typeof address === 'object' && address?.port) +
          '/sprout-ws'
      );
      clients.push(socket);
      await once(socket, 'open');
      const who = { id: 0, token: '', code: '' };
      let data: Snapshot | undefined;
      socket.on('message', (raw) => {
        const msg = JSON.parse(raw.toString());
        if (msg.w) data = msg;
        if (msg.token) Object.assign(who, msg);
      });
      function send(value: object) {
        socket.send(JSON.stringify(value));
      }
      async function wait(check: (f: Snapshot) => boolean) {
        while (!data || !check(data)) await delay(20);
        return data;
      }
      send({ type: 'join', code, token, name: 'test', color: 3 });
      await wait((f) => f.seats.some((s) => s.id === who.id));
      return { send, who, wait, socket, read: () => data! };
    }
    const a = await connect();
    const b = await connect(a.who.code);
    const pair = b.read().seats;
    assert.equal(new Set(pair.map((p) => p.name)).size, 2);
    assert.equal(new Set(pair.map((p) => p.color)).size, 2);
    b.send({ type: 'start' });
    await delay(200);
    assert.equal(a.read().w.phase, 'lobby');
    a.send({ type: 'start' });
    await a.wait((f) => f.w.phase === 'ready');
    const late = await connect(a.who.code);
    assert.equal(late.read().w.people.length, 16);
    assert(!late.read().w.people.some((p) => p.id === late.who.id));
    b.socket.close();
    await a.wait((f) => !f.seats[1].online);
    const back = await connect(a.who.code, b.who.token);
    assert.equal(back.who.id, b.who.id);
    assert.equal(back.read().seats[1].color, pair[1].color);
    assert.equal(back.read().seats[1].name, pair[1].name);
    assert.equal(new Set(back.read().w.people.map((p) => p.color)).size, 16);
    await a.wait((f) => f.w.phase === 'run');
    a.send({ type: 'i', seq: 3, x: -1, s: 0, y: 200, rank: 1, cp: 3 });
    a.send({ type: 'i', seq: 2, x: 1, s: 0 });
    const f = await back.wait((f) => f.w.t > 0.46);
    assert.equal(f.w.people[0].seq, 3);
    assert.equal(f.w.people[0].rank, 0);
    assert.equal(f.w.people[0].cp, 0);
    assert(f.w.people[1].x < -5.6);
    a.send({ type: 'i', seq: 4, x: 0, s: 0 });
    back.socket.terminate();
    await a.wait((f) => !f.seats.some((v) => v.id === b.who.id));
    assert(a.read().w.people.find((p) => p.id === b.who.id)?.bot);
    a.socket.close();
    late.socket.close();
  }
);
