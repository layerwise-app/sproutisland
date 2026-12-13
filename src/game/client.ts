import { type Input, type Snapshot } from './sim.ts';
export function client(
  onState: (s: Snapshot | null) => void,
  notify: (s: string) => void
) {
  let ws: WebSocket | undefined,
    again = 0,
    seq = 0,
    audio: AudioContext | undefined;
  const api = {
    color: 0,
    quality: true,
    mute: false,
    id: 0,
    watch: 0,
    frame: null as Snapshot | null,
    queue: [] as Input[],
    busy: false,
    sound(freq = 480, len = 0.13) {
      if (api.mute || !window.AudioContext) return;
      audio ??= new AudioContext();
      if (audio.state === 'suspended') void audio.resume();
      const o = audio.createOscillator(),
        amp = audio.createGain(),
        t = audio.currentTime;
      o.frequency.value = freq;
      o.frequency.exponentialRampToValueAtTime(freq * 1.6, t + len);
      amp.gain.value = 0.058;
      amp.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(amp).connect(audio.destination);
      o.start();
      o.stop(t + len);
    },
    send(type: string) {
      if (ws?.readyState === 1) ws.send(JSON.stringify({ type }));
    },
    input(state: Input) {
      if (ws?.readyState !== 1 || ws.bufferedAmount > 32000) return;
      const i = { ...state, seq: ++seq };
      ws.send(JSON.stringify({ ...i, type: 'i' }));
      api.queue.push(i);
      if (api.queue.length > 10) api.queue.shift();
    },
    leave(explicit = true) {
      clearTimeout(again);
      if (explicit) {
        api.send('leave');
        history.replaceState(null, '', location.pathname);
        sessionStorage.removeItem('sprout');
      }
      ws?.close();
      ws = undefined;
      api.id = api.watch = 0;
      api.busy = false;
      api.frame = null;
      api.queue = [];
      onState(null);
    },
    join(name: string, code = '', token = '') {
      if (api.busy || ws?.readyState === 1) return;
      api.busy = true;
      const url =
        import.meta.env.VITE_GAME_WS ||
        (location.protocol === 'https:' ? 'wss://' : 'ws://') +
          location.host +
          '/sprout-ws';
      // The Cloudflare development plugin forwards non-Vite upgrades to workerd.
      const socket = (ws = new WebSocket(
        url,
        import.meta.env.DEV ? ['vite-sprout'] : []
      ));
      socket.onopen = () =>
        socket.send(
          JSON.stringify({ type: 'join', code, name, color: api.color, token })
        );
      socket.onmessage = (e) => {
        if (ws !== socket) return;
        const msg = JSON.parse(e.data);
        if (msg.error) {
          api.leave();
          notify(msg.error);
          return;
        }
        if (msg.token) {
          token = msg.token;
          code = msg.code;
          api.id = msg.id;
          api.watch = 0;
          api.busy = false;
          seq = 0;
          api.queue = [];
          sessionStorage.setItem(
            'sprout',
            JSON.stringify({ code, token, name, color: api.color })
          );
          history.replaceState(
            null,
            '',
            '?room=' +
              code +
              (new URLSearchParams(location.search).has('webgl')
                ? '&webgl'
                : '')
          );
          notify('');
          return;
        }
        const frame: Snapshot = msg,
          me = frame.w.people.find((p) => p.id === api.id);
        api.queue =
          me && frame.w.phase === 'run'
            ? api.queue.filter((i) => i.seq > me.seq)
            : [];
        if (api.frame?.w.phase !== frame.w.phase) {
          if (frame.w.phase === 'run') api.sound(840, 0.32);
          if (frame.w.phase === 'end') api.sound(1040, 0.62);
        }
        api.frame = frame;
        onState(frame);
      };
      socket.onclose = () => {
        if (ws !== socket) return;
        api.busy = false;
        if (!token) {
          notify('未能连接房间服务，请重试');
          return;
        }
        notify('正在重新连接…');
        again = window.setTimeout(() => api.join(name, code, token), 850);
      };
    }
  };
  return api;
}
export type Client = ReturnType<typeof client>;
