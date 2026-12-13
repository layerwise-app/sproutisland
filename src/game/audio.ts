const samples = {
  tap: 'click_002',
  water: 'drop_001',
  jump: 'pluck_001',
  checkpoint: 'confirmation_001',
  count: 'bong_001',
  tick: 'tick_001',
  out: 'error_001',
  land: 'impactSoft_medium_000',
  hit: 'impactPunch_heavy_000',
  wood: 'footstep_wood_000',
  grass: 'footstep_grass_001',
  fall: 'impactPlank_medium_000',
  bell: 'impactBell_heavy_000',
  glide: 'cloth1',
  dive: 'bookFlip1',
  qualify: 'jingles_PIZZI01',
  win: 'jingles_STEEL00'
};
type Sample = keyof typeof samples;
export type Cue =
  Sample | 'wind' | 'splash' | 'wave' | 'roll' | 'start' | 'alert';
export function soundBank() {
  let ctx: AudioContext | undefined, master: GainNode, noise: AudioBuffer;
  const buffers = new Map<Sample, AudioBuffer>();
  const cooldown = new Map<string, number>();
  function unlock() {
    if (!window.AudioContext) return;
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return;
    }
    const ac = (ctx = new AudioContext());
    master = ac.createGain();
    master.gain.value = 0.67;
    master.connect(ac.createDynamicsCompressor()).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const n = noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    for (const k of Object.keys(samples) as Sample[]) {
      fetch('/sfx/' + samples[k] + '.mp3')
        .then((r) => r.arrayBuffer())
        .then((data) => ac.decodeAudioData(data))
        .then((buf) => buffers.set(k, buf))
        .catch(() => {});
    }
  }
  function play(cue: Cue, vol = 1, rate = 1) {
    if (!ctx) return;
    const ac = ctx,
      t = ac.currentTime;
    if (t < (cooldown.get(cue) ?? 0)) return;
    cooldown.set(
      cue,
      t +
        (['roll', 'wind', 'wave'].includes(cue)
          ? 0.84
          : cue === 'alert'
            ? 0.48
            : 0.065)
    );
    function note(k: Sample, delay = 0, pitch = 1, level = 1) {
      const source = ac.createBufferSource(),
        b = buffers.get(k),
        gain = ac.createGain();
      gain.gain.value = vol * level;
      gain.connect(master);
      if (b) {
        source.buffer = b;
        source.playbackRate.value = pitch * rate;
        source.connect(gain);
        source.start(t + delay);
      } else {
        const o = ac.createOscillator();
        o.frequency.value = 460 * pitch * rate;
        gain.gain.value *= 0.17;
        gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.085);
        o.connect(gain);
        o.start(t + delay);
        o.stop(t + delay + 0.1);
      }
    }
    function wash(
      freq: number,
      end: number,
      length: number,
      amplitude: number
    ) {
      const src = ac.createBufferSource(),
        filter = ac.createBiquadFilter(),
        env = ac.createGain();
      src.buffer = noise;
      filter.type = 'bandpass';
      filter.Q.value = 0.72;
      filter.frequency.setValueAtTime(freq, t);
      filter.frequency.exponentialRampToValueAtTime(end, t + length);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amplitude * vol, t + length * 0.18);
      env.gain.exponentialRampToValueAtTime(0.0001, t + length);
      src.connect(filter).connect(env).connect(master);
      src.start(t);
      src.stop(t + length);
    }
    switch (cue) {
      case 'splash':
        wash(2200, 300, 0.73, 0.7);
        for (let k = 0; k < 5; k++)
          note('water', k * 0.082, 0.66 + k * 0.23, 0.66);
        break;
      case 'start':
        note('bell', 0, 1.5, 0.36);
        note('checkpoint', 0.06, 1.2);
        break;
      case 'alert':
        note('tick', 0, 0.88);
        note('tick', 0.17, 1.24);
        break;
      case 'wave':
        wash(450, 1850, 1.3, 0.42);
        break;
      case 'roll':
        wash(88, 235, 0.92, 0.85);
        break;
      case 'wind':
        wash(290, 1080, 1.55, 0.33);
        break;
      case 'dive':
        wash(1600, 130, 0.41, 0.56);
        note('dive', 0, 1.6, 0.65);
        break;
      case 'glide':
        wash(360, 1100, 0.81, 0.22);
        note('glide', 0, 1.25, 0.57);
        break;
      case 'jump':
        note('jump', 0, 1, 0.78);
        note('water', 0.045, 1.65, 0.42);
        break;
      default:
        note(cue);
    }
  }
  return {
    unlock,
    play,
    mute(value: boolean) {
      if (ctx)
        master.gain.setTargetAtTime(value ? 0 : 0.67, ctx.currentTime, 0.01);
    },
    dispose() {
      void ctx?.close();
      ctx = undefined;
    }
  };
}
