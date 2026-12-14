import { drawRoute } from '../courses.ts';
import { assignSeat, fillBots } from '../names.ts';
import { readMove } from '../moves.ts';
import {
  idle,
  nextRound,
  player,
  tick,
  world,
  type Seat,
  type Input
} from '../sim.ts';
import {
  decodeInput,
  encodeFrame,
  version,
  type Base,
  type Link,
  type Reason
} from './protocol.ts';

type Member = Seat & {
  token: string;
  link?: Link;
  expires: number;
  packet?: ReturnType<typeof decodeInput>;
  control: Input;
  gaps: number;
};

export class HostRoom {
  private members = new Map<string, Member>();
  private nextId = 0;
  private revision = 0;
  private run = 0;
  private w = world();
  private base?: Base;
  private closed = false;
  private code: string;
  constructor(code: string) {
    this.code = code;
  }

  accept(link: Link, local = false) {
    let member: Member | undefined;
    const timeout = setTimeout(() => link.close(), 14000);
    const reject = (reason: Reason) => {
      clearTimeout(timeout);
      link.send({ type: 'error', reason });
      link.receive = undefined;
      setTimeout(() => link.close(), 300);
    };
    link.onClose = () => {
      clearTimeout(timeout);
      if (this.closed || !member || member.link !== link) return;
      member.link = undefined;
      member.online = false;
      member.expires = performance.now() + 15000;
      member.packet = undefined;
      member.control = { ...idle(), seq: member.control.seq };
      this.publish();
    };
    link.receive = (msg) => {
      if (this.closed || !msg) return;
      if (!member) {
        if (
          msg instanceof ArrayBuffer ||
          msg.type !== 'join' ||
          msg.version !== version
        )
          return reject('version');
        clearTimeout(timeout);
        const existing = this.members.get(msg.token);
        if (
          msg.token &&
          (!existing ||
            existing.id === 1 ||
            (!existing.online && existing.expires <= performance.now()))
        )
          return reject('expired');
        if (existing) {
          member = existing;
          const old = member.link;
          member.link = link;
          member.online = true;
          member.packet = undefined;
          member.control = { ...idle(), seq: member.control.seq };
          old?.send({ type: 'error', reason: 'expired' });
          if (old) setTimeout(() => old.close(), 200);
        } else {
          if (this.members.size >= 16) return reject('full');
          member = {
            ...assignSeat(this.members.values(), {
              name: msg.name,
              color: typeof msg.color === 'number' ? msg.color : undefined
            }),
            id: ++this.nextId,
            token: crypto.randomUUID(),
            online: true,
            link,
            expires: 0,
            control: idle(),
            gaps: 0
          };
          this.members.set(member.token, member);
        }
        link.send({
          type: 'welcome',
          id: member.id,
          token: member.token,
          seq: member.control.seq
        });
        this.publish();
        return;
      }
      if (member.link !== link) return;
      if (msg instanceof ArrayBuffer) {
        if (this.w.phase !== 'run') return;
        const item = decodeInput(msg, this.run);
        const applied = member.control.seq;
        if (
          item &&
          item.seq > (member.packet?.seq ?? applied) &&
          item.seq - applied <= 3600
        )
          member.packet = item;
      } else if (msg.type === 'leave' && !local) {
        this.remove(member);
        this.publish();
      } else if (
        msg.type === 'start' &&
        local &&
        ['lobby', 'end'].includes(this.w.phase)
      ) {
        const route = drawRoute(this.w.phase === 'end' ? this.w.route : []);
        this.w = world();
        this.w.route = route;
        this.w.people = Array.from(this.members.values(), (m) =>
          player(m.id, m.name, m.color)
        );
        fillBots(this.w.people);
        nextRound(this.w, 1);
        this.publish();
      }
    };
  }

  private remove(m: Member) {
    this.members.delete(m.token);
    const p = this.w.people.find((p) => p.id === m.id);
    if (p) p.bot = true;
    const link = m.link;
    m.link = undefined;
    link?.close();
  }

  private publish() {
    const seats = Array.from(
      this.members.values(),
      ({ id, name, color, online }) => ({ id, name, color, online })
    );
    this.base = {
      type: 'base',
      revision: ++this.revision,
      run: this.run,
      frame: { code: this.code, host: 1, seats, w: structuredClone(this.w) }
    };
    for (const m of this.members.values()) m.link?.send(this.base);
  }

  step(now = performance.now()) {
    if (this.closed) return;
    let changed = false;
    for (const m of this.members.values()) {
      if (!m.online && now >= m.expires) {
        this.remove(m);
        changed = true;
      }
    }
    const phase = this.w.phase;
    if (phase === 'lobby' || phase === 'end') {
      if (changed) this.publish();
      return;
    }
    const inputs = new Map<number, Input>();
    if (phase === 'run')
      for (const m of this.members.values()) {
        const next = m.packet && readMove(m.packet, m.control.seq, 1);
        if (next) {
          m.control = next;
          m.gaps = 0;
        } else if (++m.gaps > 3) m.control = { ...idle(), seq: m.control.seq };
        inputs.set(m.id, { ...m.control, j: !!next?.j, d: !!next?.d });
      }
    tick(this.w, inputs);
    if (this.w.phase !== phase) {
      if (this.w.phase === 'run') this.run++;
      for (const m of this.members.values()) {
        m.packet = undefined;
        m.control = { ...idle(), seq: m.control.seq };
      }
      changed = true;
    }
    if (changed || !this.base) return this.publish();
    const data = encodeFrame(this.base, this.w, ++this.revision);
    for (const m of this.members.values()) m.link?.send(data);
  }

  close() {
    this.closed = true;
    for (const m of this.members.values()) {
      m.link?.send({ type: 'error', reason: 'closed' });
      if (m.link) setTimeout(() => m.link?.close(), 200);
    }
    this.members.clear();
  }
}
