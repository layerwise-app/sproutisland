import type { Quality } from './resolution.ts';
import type { Input, Snapshot } from './sim.ts';
import { soundBank, type Cue } from './audio.ts';
import { connect } from './net/peer.ts';
import {
  decodeFrame,
  encodeInput,
  version,
  type Base,
  type Link,
  type Reason
} from './net/protocol.ts';

const errors: Record<Reason, [string, string]> = {
  closed: ['房主已离开，房间已解散', 'The host left and the room closed.'],
  missing: ['找不到房间，请核对房间码', 'Room not found. Check the code.'],
  expired: ['席位已过期，请重新加入', 'Seat expired. Join again.'],
  full: ['房间已满', 'Room is full.'],
  version: [
    '游戏版本不同，请刷新页面',
    'Game version mismatch. Reload the page.'
  ],
  network: ['未能连接房主，请重试', 'Could not reach the host. Try again.'],
  signaling: [
    '无法连接联机服务，请重试',
    'Could not reach the matchmaking service. Try again.'
  ],
  unsupported: [
    '当前浏览器不支持 WebRTC',
    'This browser does not support WebRTC.'
  ]
};

export function client(
  onState: (s: Snapshot | null) => void,
  notify: (s: string) => void,
  setBusy: (value: boolean) => void
) {
  const audio = soundBank();
  let session: AbortController | undefined,
    link: Link | undefined,
    base: Base | undefined;
  let seq = 0,
    revision = 0,
    again = 0,
    timeout = 0;
  function stop() {
    clearTimeout(again);
    again = 0;
    clearTimeout(timeout);
    session?.abort();
    session = undefined;
    link?.close();
    link = base = undefined;
    revision = 0;
    api.queue = [];
  }
  function render(frame: Snapshot) {
    const prev = api.frame?.w,
      cur = frame.w,
      me = cur.people.find((p) => p.id === api.id);
    api.queue =
      me && cur.phase === 'run' ? api.queue.filter((i) => i.seq > me.seq) : [];
    if (
      cur.phase === 'ready' &&
      Math.ceil(prev?.timer ?? 0) !== Math.ceil(cur.timer)
    )
      api.sound('count', 0.65, 1.1);
    if (prev?.phase !== cur.phase) {
      if (cur.phase === 'run') api.sound('start');
      if (cur.phase === 'end') api.sound('win');
      if (cur.phase === 'score' && !me?.rank) api.sound('out');
    }
    if (
      cur.round < 4 &&
      prev?.round === cur.round &&
      me?.rank &&
      !prev.people.find((p) => p.id === api.id)?.rank
    )
      api.sound('qualify');
    api.frame = frame;
    onState(frame);
    if (
      import.meta.env.DEV &&
      new URLSearchParams(location.search).has('stats')
    )
      window.dispatchEvent(new CustomEvent('sprout-frame', { detail: frame }));
  }
  const api = {
    color: 0,
    quality: 'high' as Quality,
    mute: false,
    en: false,
    id: 0,
    watch: 0,
    frame: null as Snapshot | null,
    queue: [] as Input[],
    audio,
    sound(cue: Cue = 'tap', volume = 0.6, rate = 1) {
      if (!api.mute) audio.play(cue, volume, rate);
    },
    send(type: 'start') {
      link?.send({ type });
    },
    input(state: Input) {
      if (!link || !base) return;
      api.queue.push({ ...state, seq: ++seq });
      if (api.queue.length > 32) api.queue.shift();
      link.send(encodeInput(base.run, api.queue));
    },
    leave(explicit = true) {
      if (explicit) {
        if (api.frame?.host !== api.id) link?.send({ type: 'leave' });
        const url = new URL(location.href);
        url.searchParams.delete('room');
        history.replaceState(null, '', url);
        sessionStorage.removeItem('sprout');
      }
      stop();
      api.id = api.watch = seq = 0;
      api.frame = null;
      setBusy(false);
      onState(null);
    },
    join(name: string, code = '', token = '') {
      if (session || again || api.frame) return;
      const hosting = !code;
      let deadline = token ? performance.now() + 15000 : 0,
        retries = 0;
      const attempt = async () => {
        again = 0;
        setBusy(true);
        const controller = (session = new AbortController());
        const { signal } = controller;
        function fail(reason: Reason) {
          if (signal.aborted) return;
          stop();
          if (
            (reason === 'network' || reason === 'signaling') &&
            (token ? !hosting && performance.now() < deadline : retries++ < 1)
          ) {
            notify(api.en ? 'Reconnecting…' : '正在重新连接…');
            again = window.setTimeout(attempt, 750);
            return;
          }
          if (token && reason === 'missing') reason = 'closed';
          api.leave();
          notify(errors[reason][Number(api.en)]);
        }
        try {
          const channel = await connect(code, signal);
          if (signal.aborted) return;
          link = channel;
          timeout = window.setTimeout(() => fail('network'), 5000);
          channel.onClose = () => {
            if (signal.aborted) return;
            if (!deadline) deadline = performance.now() + 15000;
            fail(hosting ? 'closed' : 'network');
          };
          channel.receive = (msg) => {
            if (signal.aborted || !msg) return;
            if (msg instanceof ArrayBuffer) {
              if (!base) return;
              const result = decodeFrame(base, msg, revision);
              if (!result) return;
              revision = result.revision;
              render(result.frame);
            } else if (msg.type === 'error') {
              fail(Object.hasOwn(errors, msg.reason) ? msg.reason : 'network');
            } else if (msg.type === 'welcome') {
              api.id = msg.id;
              seq = msg.seq;
              token = msg.token;
            } else if (msg.type === 'base' && msg.revision > revision) {
              const frame = msg.frame;
              const seat = frame.seats.find((s) => s.id === api.id);
              if (
                !seat ||
                frame.seats.length > 16 ||
                frame.w.people.length > 16 ||
                (!hosting && frame.code !== code)
              )
                return fail('network');
              if (!base) {
                clearTimeout(timeout);
                deadline = 0;
                setBusy(false);
                notify('');
                name = seat.name;
                api.color = seat.color;
                if (!hosting) {
                  sessionStorage.setItem(
                    'sprout',
                    JSON.stringify({ name, color: seat.color, code, token })
                  );
                  const url = new URL(location.href);
                  url.searchParams.set('room', code);
                  history.replaceState(null, '', url);
                }
              }
              base = msg;
              revision = msg.revision;
              render(frame);
            }
          };
          channel.send({
            type: 'join',
            version,
            name,
            color: api.color,
            token
          });
        } catch (e) {
          if (!signal.aborted)
            fail(
              typeof e === 'string' && Object.hasOwn(errors, e)
                ? (e as Reason)
                : 'network'
            );
        }
      };
      void attempt();
    }
  };
  return api;
}
export type Client = ReturnType<typeof client>;
