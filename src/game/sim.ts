import {
  course,
  raceTile,
  stations,
  gridIndex,
  sinkTime,
  belts,
  beltSpeed,
  shuttleX,
  hazards,
  steerCourse,
  frost
} from './courses.ts';
export const colors = [
  '#aff044',
  '#ff785b',
  '#ffdb50',
  '#4de8c0',
  '#52bcff',
  '#bd92ff',
  '#ff328b',
  '#ff921a',
  '#f9faf1',
  '#4354ed',
  '#13824b',
  '#cf2338',
  '#8b54cc',
  '#af6e42',
  '#13c6e4',
  '#465876'
];
export const C = {
  dt: 1 / 30,
  speed: 7.6,
  // The sprout spans 1.31 units across the arms at rest.
  bodyRadius: 0.67,
  jump: 9.6,
  gravity: 25,
  glide: 1.1,
  dive: 17.8,
  slide: 0.5,
  coyote: 0.1,
  buffer: 0.12,
  sink: 0.9,
  wave: 5.6,
  race: 90,
  fruitPeriod: 4,
  roll: 8.5,
  mill: 60,
  spindle: 5.7,
  gap: 1.5,
  fan: 5,
  warning: 1.5,
  spring: 3.55,
  line: -4
};
export const clamp = (n: number, l: number, h: number) =>
  Math.max(l, Math.min(n, h));
export const tau = Math.PI * 2;
export type Input = {
  x: number;
  s: number;
  j: boolean;
  g: boolean;
  d: boolean;
  seq: number;
};
export const idle = (): Input => ({
  x: 0,
  s: 0,
  j: false,
  g: false,
  d: false,
  seq: 0
});
export function player(id: number, name: string, color: number, bot = false) {
  return {
    id,
    name,
    color,
    bot,
    x: 0,
    s: 0,
    y: 0,
    vx: 0,
    vs: 0,
    vy: 0,
    face: 0,
    drum: 0,
    ground: 0,
    grace: 0,
    buffer: 0,
    glide: C.glide,
    flying: false,
    used: false,
    dive: 0,
    slide: 0,
    stun: 0,
    safe: 0,
    respawn: 0,
    cp: 0,
    best: 0,
    at: 0,
    crowns: 0,
    rank: 0,
    out: false,
    seq: 0,
    boost: 0,
    land: 0,
    bumps: 0,
    jet: 0,
    shortcut: false,
    slip: 0
  };
}
export type Player = ReturnType<typeof player>;
export function world() {
  return {
    t: 0,
    round: 1,
    route: [1, 2, 3, 4],
    phase: 'lobby' as 'lobby' | 'ready' | 'run' | 'score' | 'end',
    timer: 0,
    people: [] as Player[],
    tilt: 0,
    omega: 0,
    pads: [-10, -10, -10],
    order: [] as number[],
    finalSeeds: [] as number[],
    winner: -1,
    bar: 0.79,
    dropped: [] as number[],
    clock: 3.5,
    gust: 0,
    dir: 1,
    tip: 0,
    duel: false,
    redo: 0,
    offset: 0,
    fallAt: 0
  };
}
export type World = ReturnType<typeof world>;
export const docks = [
  [0, 0, 17, 10],
  [0, 25, 17, 7],
  [0, 52, 16, 9],
  [0, 103, 16, 10]
];
export const lilies = [
  [4, 8.4],
  [5, 13.6],
  [4, 18.6]
];
export const stones = [
  [-1.8, 31.6],
  [0.55, 36.2],
  [-0.92, 40.8],
  [1.45, 45.4]
];
export const padHeight = (a: number) =>
  a <= C.sink || a >= 3.5
    ? 0
    : -1.6 * clamp(Math.min(a - C.sink, 3.5 - a) / 0.3, 0, 1);
export const waveX = (t: number) => ((t % C.wave) / C.wave) * 26 - 13;
export const lines = [0, 102, 204, 144, 0, 152, 152, 152, 0];
export const ferries = [61, 67, 82, 88, 94];
export const boatX = (i: number, t: number, lane: number) =>
  lane * 3.05 + Math.sin(t * (i < 2 ? 1.28 : 1.72) + i * 2.34) * 1.77;
export const oarAngle = (t: number) => t * 1.42;
export const swell = (t: number) => 99 - (t % 4.25) * 5;
export const trenches = [128, 163, 188];
export const inTrench = (s: number) =>
  trenches.some((z) => Math.abs(s - z) < 2);
export const swings = [113, 139, 149, 175, 198];
export const swingAngle = (i: number, t: number) =>
  0.92 * Math.sin(t * (1.63 + i * 0.14) + i * 2.61);
export function pendulum(i: number, t: number) {
  const a = swingAngle(i, t);
  return {
    x: road(swings[i]) + 6.25 * Math.sin(a),
    y: hill(swings[i]) + 7.53 - 6.25 * Math.cos(a)
  };
}
// The same parametric positions drive the visible drums, feet and bot trajectories.
export const cloudPath = [
  0, 9, 15.2, 21.4, 32, 41, 47, 53, 59, 70, 79, 85.5, 92, 98.5, 109, 118, 124.5,
  131, 142
];
export const launchDrum = (i: number) =>
  i === 3 || i === 8 || i === 13 || i === 17;
export const drumRadius = (i: number) =>
  launchDrum(i) ? 2.68 : i >= 15 ? 1.94 : i >= 10 ? 2.11 : i < 4 ? 2.58 : 2.34;
export const drumX = (i: number, t: number) => {
  if (i > 9)
    return deck(i) ? 0 : (i % 2 ? 1 : -1) * 2.38 * Math.sin(t * 1.5 + i * 1.73);
  const a = [0, 1.65, -1.3, 1.3, 0, -1.7, 1.5, -1.7, 1.2, 0][i];
  return a * Math.sin(t * (i < 4 ? 1.13 : 1.54) + i * 0.75);
};
export const deck = (i: number) => [0, 4, 9, 14, 18].includes(i);
export const drumY = (i: number, t: number) =>
  i < 10
    ? 0
    : i === 18
      ? 3.6
      : i === 14
        ? 1.8
        : (i < 14 ? (i - 9) * 0.36 : 1.8 + (i - 14) * 0.43) +
          0.42 * Math.sin(t * 2.36 + i * 2.52);
export const crosswind = (s: number) =>
  s > 79 && s < 105 ? 2.7 : s > 116 && s < 138 ? -3.15 : 0;
export const pulse = (w: World) =>
  w.duel ? ((w.t % 4.2) - 1.1) * 4.25 + 1.1 : -50;
export const fallOrder = (w: World) =>
  w.duel ? [0, 6, 3, 9, 1, 7, 2, 8, 11, 10, 4, 5] : dropOrder;
export const secondSweep = (w: World) =>
  w.duel ||
  (w.dropped.length >= 2 && (w.dropped.length > 2 || w.t - w.fallAt >= 1.35));
export const sweepDistance = (w: World, p: Player) => {
  const cycle = secondSweep(w) ? Math.PI : tau;
  return (Math.atan2(p.x, p.s) - w.bar + tau * 100) % cycle;
};
export const turnSpeed = (w: World) =>
  tau /
  (w.duel
    ? Math.max(2.86, 4.75 - w.t * 0.11)
    : Math.max(3.25, 6.8 - w.t * 0.145));
export function surface(w: World, x: number, s: number): [number, number] {
  const id = course(w);
  if (id === 8) {
    const tile = gridIndex(x, s);
    return tile >= 0 && (w.phase === 'end' || w.t < sinkTime(tile, w))
      ? [tile, 0]
      : [-1, -50];
  }
  if (id >= 5) {
    const tile = raceTile(id, x, s, w.t);
    return tile < 0 ? [-1, -50] : [tile, 0];
  }
  if (course(w) === 2) {
    const dx = x - road(s);
    if (s < -5 || s > 211 || inTrench(s)) return [-1, -50];
    if (s > 51 && s < 74 && dx > 6.64 && dx < 12.7)
      return [12, hill(s) + ramp(s)];
    if (Math.abs(s - C.mill) < C.gap) return [-1, -50];
    if (Math.abs(dx) < 7.1 || (s >= 42 && s <= 51 && dx > 6 && dx < 11))
      return [0, hill(s)];
    return [-1, -50];
  }
  if (course(w) === 3) {
    for (const [i, z] of cloudPath.entries()) {
      if (
        deck(i)
          ? Math.abs(s - z) < (i === 4 ? 4 : 5) && Math.abs(x) < 6.8
          : Math.hypot(x - drumX(i, w.t), s - z) < drumRadius(i)
      )
        return [i, drumY(i, w.t)];
    }
    return [-1, -50];
  }
  if (course(w) === 4) {
    const r = Math.hypot(x, s),
      i = petal(x, s);
    if (r <= 2.13) return [12, 0];
    const a = Math.atan2(x, s) - (i * tau) / 12;
    const width = Math.abs(r * Math.sin(a));
    if (
      !w.dropped.includes(i) &&
      r < 9.66 - 0.4 * (width / 2.4) ** 4 &&
      r * Math.cos(a) < 2.1 + 7.53 * Math.cos(w.tip)
    )
      return [i, -(r * Math.cos(a) - 2.1) * Math.tan(w.tip)];
    return [-1, -50];
  }
  if (Math.hypot(x, s - 74) < 5.4) return [11, 0];
  for (const [i, z] of ferries.entries()) {
    if (Math.abs(s - z) > 2.04) continue;
    for (const lane of [-1, 1]) {
      if (Math.abs(x - boatX(i, w.t, lane)) < (lane === 1 ? 1.66 : 2.1))
        return [12 + i * 2 + (lane === 1 ? 1 : 0), 0];
    }
  }
  for (const [i, [cx, cs, b, d]] of docks.entries())
    if (Math.abs(x - cx) <= b / 2 + 0.1 && Math.abs(s - cs) <= d / 2 + 0.1)
      return [i === 3 ? 22 : i, 0];
  if (((x + 3.6) / 4.05) ** 2 + ((s - 13) / 6.65) ** 2 < 1.04)
    return [3, 0.22 + w.tilt * (s - 13)];
  for (const [i, [cx, cs]] of lilies.entries()) {
    const a = w.t - w.pads[i];
    if (Math.hypot(x - cx, s - cs) < 2.09 && padHeight(a) > -0.61)
      return [4 + i, padHeight(a)];
  }
  for (const [i, [cx, cs]] of stones.entries())
    if (Math.abs(x - cx) < 2.08 && Math.abs(s - cs) < 1.76) return [7 + i, 0];
  return [-1, -50];
}
export function machines(w: World, h: number) {
  w.t += h;
  if (course(w) === 4) {
    w.bar += h * turnSpeed(w);
    if (w.dropped.length === 10) {
      w.tip = Math.min(0.59, w.tip + h * 0.042);
      return;
    }
    if (w.gust > 0) {
      w.gust = Math.max(0, w.gust - h);
      return;
    }
    w.clock -= h;
    if (w.clock <= 1e-7) {
      w.fallAt = w.t;
      w.dropped.push((fallOrder(w)[w.dropped.length] + w.offset) % 12);
      const n = w.dropped.length;
      w.clock =
        n % 2 ? C.warning : C.warning + Math.max(0.48, 1.24 - n * 0.092);
      if (n >= 6 && n < 10 && n % 2 === 0) {
        w.gust = 2.45;
        w.dir *= -1;
      }
    }
    return;
  }
  if (course(w) !== 1) return;
  const torque = w.people.reduce(
    (v, p) => v + (p.ground === 3 && !p.out ? 13 - p.s : 0),
    0
  );
  w.omega += (clamp(torque * 1.24, -8, 8) - w.tilt * 28 - w.omega * 5) * h;
  w.tilt = clamp(w.tilt + w.omega * h, -0.188, 0.188);
  if (Math.abs(w.tilt) === 0.188) w.omega = 0;
}
export const respawnS = (round: number, cp: number) =>
  round >= 5
    ? stations[cp] || 1
    : ([[1], [1, 25, 52, 74], [1, 36, 102, 154], [1, 32, 70, 109]][round]?.[
        cp
      ] ?? 1);
function reset(w: World, p: Player) {
  const { id, name, color, bot, cp, best, at, seq } = p;
  Object.assign(p, player(id, name, color, bot), {
    cp,
    best,
    at,
    seq,
    x: ((Math.abs(id) % 5) - 2) * 1.25,
    s: respawnS(course(w), cp),
    safe: 1
  });
  if (course(w) === 2) p.x = road(p.s);
  if (course(w) === 1 && cp === 3) p.x = id % 2 ? 3 : -3;
  [p.ground, p.y] = surface(w, p.x, p.s);
  p.drum = p.ground;
}
export function hit(
  p: Player,
  vx: number,
  vs: number,
  vy: number,
  lock: number
) {
  if (p.safe > 0 || p.respawn || p.out || p.rank) return;
  Object.assign(p, {
    vx,
    vs,
    vy,
    stun: lock,
    safe: lock + 1,
    ground: -1,
    dive: 0,
    grace: 0,
    flying: false,
    bumps: p.bumps + 1
  });
}
const approach = (a: number, b: number, n: number) => a + clamp(b - a, -n, n);
export function move(w: World, p: Player, i: Input, h: number) {
  if (p.rank || p.out) return;
  if (p.respawn > 0) {
    p.respawn -= h;
    if (p.respawn <= 0) reset(w, p);
    return;
  }
  for (const k of [
    'stun',
    'safe',
    'dive',
    'land',
    'buffer',
    'grace',
    'slide',
    'jet',
    'slip'
  ] as const)
    p[k] = Math.max(0, p[k] - h);
  const map = course(w);
  if (p.ground >= 0 && map === 5) {
    const belt = belts.findIndex((z) => Math.abs(p.s - z) < 3.15);
    if (belt >= 0) p.x += beltSpeed(belt) * h;
  }
  if (map === 7 && p.ground > 0)
    p.x += shuttleX(p.ground - 1, w.t) - shuttleX(p.ground - 1, w.t - h);
  const can = !p.stun && !p.slide && !p.slip;
  const length = Math.hypot(i.x, i.s),
    x = i.x / Math.max(length, 1),
    s = i.s / Math.max(length, 1);
  if (course(w) === 3 && p.ground >= 0)
    p.x += drumX(p.ground, w.t) - drumX(p.ground, w.t - h);
  if (course(w) === 1 && p.ground >= 12 && p.ground < 22) {
    const index = Math.floor((p.ground - 12) / 2),
      lane = p.ground % 2 ? 1 : -1;
    p.x += boatX(index, w.t, lane) - boatX(index, w.t - h, lane);
  }
  if (course(w) === 3 && p.ground < 0)
    p.x += h * crosswind(p.s) * (p.flying ? 1.23 : 1);
  if (i.j && can) p.buffer = C.buffer;
  if (p.ground >= 0) {
    p.grace = C.coyote;
    const y = surface(w, p.x, p.s)[1];
    if (y > -10 && Math.abs(p.y - y) < 0.42) p.y = y;
  }
  if (can && p.buffer && p.grace && !p.used) {
    const lift =
      course(w) === 3 && launchDrum(p.ground)
        ? C.spring
        : course(w) === 1 && p.ground === 3
          ? clamp((p.s - 13) * w.omega * 1.7, 0, 6)
          : 0;
    p.vy = C.jump + lift;
    p.boost = lift;
    p.ground = -1;
    p.grace = p.buffer = 0;
  }
  if (can && !p.dive) {
    if (length > 0.03) p.face = Math.atan2(x, s);
    if (i.d && p.ground < 0 && !p.used) {
      p.used = true;
      p.dive = 0.36;
      p.vy = Math.min(p.vy, 0) - 2.4;
      p.vx = Math.sin(p.face) * C.dive;
      p.vs = Math.cos(p.face) * C.dive;
    } else {
      const accel = (p.ground < 0 ? 32 : map === 6 && frost(p.s) ? 21 : 67) * h;
      p.vx = approach(p.vx, x * C.speed, accel);
      p.vs = approach(p.vs, s * C.speed, accel);
    }
  } else if (p.slide) {
    p.vx *= Math.exp(-6 * h);
    p.vs *= Math.exp(-6 * h);
  }
  p.flying = !!(
    i.g &&
    can &&
    p.ground < 0 &&
    !p.used &&
    p.vy <= 0 &&
    p.glide > 0
  );
  if (p.flying) {
    p.glide -= h;
    p.vy = Math.max(p.vy - C.gravity * h, -2.95);
  } else p.vy -= C.gravity * h;
  if (course(w) === 2) {
    const dx = p.x - road(p.s);
    if (
      p.ground < 0 &&
      i.g &&
      !p.used &&
      !p.stun &&
      p.s >= 42 &&
      p.s < 49.5 &&
      dx > 3.5 &&
      dx < 11 &&
      fan(w.t) &&
      p.y > hill(p.s) + 0.05
    )
      p.jet = 1.69;
    if (p.jet && p.ground < 0 && i.g && !p.used && !p.stun) {
      p.flying = true;
      p.vs = Math.max(p.vs, 10.6);
      if (p.s < 49.5) p.vy = 10.4;
    }
    if (p.shortcut && p.s < 77 && p.vs > 1) p.vs = 12.4;
    if (p.slip) {
      p.vx = -1.2;
      p.vs = -10;
    }
  }
  if (course(w) === 4) {
    if (w.gust > 0 && w.gust <= 1.45) p.x += w.dir * h * 5.55;
    if (p.ground !== -1 && w.tip) {
      const v = (h * w.tip * 21) / Math.max(1, Math.hypot(p.x, p.s));
      p.x += p.x * v;
      p.s += p.s * v;
    }
  }
  p.x += p.vx * h;
  p.s += p.vs * h;
  if (course(w) === 2) {
    const dx = p.x - road(p.s);
    if (
      p.y < hill(p.s) + 0.55 &&
      p.y > hill(p.s) - 0.32 &&
      Math.abs(dx) < 7.5 &&
      (dx < 0 || p.s < 41 || p.s > 74)
    ) {
      const bounded = clamp(dx, -6.52, 6.52);
      if (bounded !== dx) {
        p.x = road(p.s) + bounded;
        p.vx = 0;
      }
    }
    if (p.s >= 50.6 && p.s < 52 && dx > 6.5 && p.y < hill(51) + 3.2) {
      p.s = 50.59;
      p.vs = 0;
    }
    if (
      p.s > 51 &&
      p.s < 74 &&
      dx > 6.61 &&
      dx < 12.8 &&
      p.y < hill(p.s) + ramp(p.s) - 0.16 &&
      !p.slip &&
      !p.shortcut
    ) {
      p.x = road(p.s) + 6.6;
      p.vx = 0;
    }
    if (
      p.s >= 52 &&
      p.s < 73 &&
      dx > 6.6 &&
      dx < 12.8 &&
      !p.shortcut &&
      !p.slip &&
      p.y < hill(p.s) + ramp(p.s) + 0.23 &&
      p.vy < 0
    ) {
      if (p.jet && Math.hypot(dx - 9.3, p.s - 59) < 2.16) p.shortcut = true;
      else p.slip = (p.s - 49) / 10;
    }
    if (p.slip && p.s <= 51) {
      p.slip = 0;
      p.jet = 0;
      p.vs = 0;
    }
    if (p.shortcut && p.s >= 72 && p.s < 74) {
      p.x = approach(p.x, 6.3, h * 10);
    }
  }
  const [tile, y] = surface(w, p.x, p.s);
  const air = p.ground < 0;
  p.ground = -1;
  if (
    tile !== -1 &&
    p.vy <= 0 &&
    p.y >= y - (air ? 0.13 : 0.23) &&
    p.y + p.vy * h <= y + (air ? 0.001 : 0.25)
  ) {
    p.ground = tile;
    p.y = y;
    p.vy = 0;
    p.glide = C.glide;
    p.flying = false;
    if (air) {
      p.land = 0.19;
      if (p.used) {
        p.slide = C.slide;
        p.vx *= 0.65;
        p.vs *= 0.65;
        p.buffer = 0;
      }
      p.dive = 0;
      p.used = false;
    }
    if (map >= 5 && map <= 7) {
      if (p.cp < 3 && tile === 0 && p.s >= stations[p.cp + 1]) p.cp++;
      if (p.s > p.best) {
        p.best = p.s;
        p.at = w.t;
      }
    } else if (course(w) === 3) {
      p.drum = tile;
      const mark = [0, 4, 9, 14].indexOf(tile);
      if (mark === p.cp + 1) p.cp = mark;
      if ((p.cp || tile < 4) && p.s > p.best) {
        p.best = p.s;
        p.at = w.t;
      }
    } else if (course(w) === 2) {
      if (p.s >= [36, 102, 154][p.cp]) p.cp++;
      if (p.s > p.best) {
        p.best = p.s;
        p.at = w.t;
      }
    } else if (course(w) === 1) {
      if (tile >= 4 && tile <= 6 && w.t - w.pads[tile - 4] > 3.5)
        w.pads[tile - 4] = w.t;
      if (tile === [1, 2, 11][p.cp]) p.cp++;
      if ((tile <= 1 || p.cp || tile < 7) && p.s > p.best) {
        p.best = Math.min(p.s, [25, 52, 74, 102][p.cp]);
        p.at = w.t;
      }
    }
  } else p.y += p.vy * h;
  if (map >= 5) return hazards(map, w, p, hit);
  if (course(w) === 3) {
    if (p.y < (p.s > 115 ? -0.9 : -2.7)) {
      p.respawn = 0.67;
      p.bumps++;
    }
    return;
  }
  if (course(w) === 4) {
    const r = Math.hypot(p.x, p.s);
    if (r < 2.15 && p.y < 0.5 && p.y > -0.17 && p.vy <= 0) {
      const a = Math.atan2(p.x, p.s);
      p.vx = 9 * Math.sin(a);
      p.vs = 9 * Math.cos(a);
      p.vy = 5;
      p.ground = -1;
      p.stun = 0.25;
      p.bumps++;
    }
    const delta = Math.atan2(p.x, p.s) - w.bar;
    const side = Math.cos(delta) > 0 ? 1 : -1;
    if (
      r > 1.05 &&
      r < 10 &&
      (side > 0 || secondSweep(w)) &&
      Math.abs(r * Math.sin(delta)) < 0.63 &&
      p.y < 0.78 &&
      p.y > -1.05
    ) {
      hit(
        p,
        side * (Math.cos(w.bar) * 7 + Math.sin(w.bar) * 6.6),
        side * (Math.cos(w.bar) * 6.6 - Math.sin(w.bar) * 7),
        3.6,
        0.5
      );
    }
    if (
      w.duel &&
      r > 2 &&
      Math.abs(r - pulse(w)) < 0.49 &&
      p.y < 0.79 &&
      p.y > -0.6
    )
      hit(p, (p.x / r) * 7.8, (p.s / r) * 7.8, 4, 0.34);
    if (p.y < C.line) p.out = true;
    return;
  }
  if (course(w) === 2) {
    for (const [n, z] of swings.entries()) {
      if (Math.abs(p.s - z) > 2.04) continue;
      const a = pendulum(n, w.t);
      if (Math.hypot(p.x - a.x, p.y + 0.57 - a.y, p.s - z) < 2.01)
        hit(p, Math.sign(a.x - pendulum(n, w.t - 0.02).x) * 9, -6, 5, 0.46);
    }
    for (const a of fruit(w.t)) {
      if (
        Math.hypot(
          p.x - a.x,
          p.y + 0.59 - hill(a.s) - 1.22 - fruitLift(a.s),
          p.s - a.s
        ) < 1.84
      )
        hit(p, clamp((p.x - a.x) * 4, -6, 6), -7.5, 4.7, 0.53);
    }
    const dx = p.x - road(C.mill),
      dy = p.y + 0.58 - hill(C.mill) - C.spindle;
    const delta = Math.atan2(dx, -dy) - millAngle(w.t);
    const r = Math.hypot(dx, dy);
    if (
      Math.abs(p.s - C.mill) < 0.77 &&
      r < 8.15 &&
      Math.abs(Math.sin(2 * delta)) * r < 2.12
    )
      hit(p, 4, -6, 4.6, 0.48);
    if (p.y < hill(p.s) - 2.4) {
      p.respawn = 0.8;
      p.bumps++;
    }
    return;
  }
  if (p.s > 29 && p.s < 47.6 && Math.abs(waveX(w.t) - p.x) < 0.68 && p.y < 0.89)
    hit(p, 8, -1, 4, 0.42);
  if (p.s > 68.5 && p.s < 79.5 && p.y < 0.72 && p.y > -0.7) {
    const a = oarAngle(w.t),
      d = p.x * Math.cos(a) - (p.s - 74) * Math.sin(a);
    if (Math.abs(d) < 0.54 && Math.hypot(p.x, p.s - 74) < 5.45) {
      const sign = Math.sign(p.x * Math.sin(a) + (p.s - 74) * Math.cos(a));
      hit(p, Math.cos(a) * sign * 7, -Math.sin(a) * sign * 7, 4, 0.38);
    }
  }
  if (p.s > 80 && p.s < 98 && Math.abs(p.s - swell(w.t)) < 0.68 && p.y < 0.77)
    hit(p, 1, -8, 4, 0.42);
  if (p.y < -1.25) {
    p.respawn = 0.82;
    p.bumps++;
  }
}

// Rounded shoulders let a high jump clear another sprout without a sudden
// full-width sideways correction when the jumper comes back down.
export function collide(a: Player, b: Player) {
  if (a.rank || b.rank || a.respawn || b.respawn || a.out || b.out) return 0;
  const x = a.x - b.x,
    s = a.s - b.s;
  const width = 2 * C.bodyRadius;
  const d2 = x * x + s * s;
  if (d2 >= width * width) return 0;
  const shoulder = Math.max(0, Math.abs(a.y - b.y) - 0.72) / 0.46;
  const span2 = width * width * (1 - shoulder * shoulder);
  if (d2 >= span2) return 0;
  const d = Math.sqrt(d2);
  const depth = Math.sqrt(span2) - d;
  // Simultaneous respawns can share an exact centre. Choose the same
  // separation axis on the host and in prediction, even for a reversed pair.
  let dx: number, ds: number;
  if (d > 1e-7) {
    dx = x / d;
    ds = s / d;
  } else {
    const angle = (Math.min(a.id, b.id) * 31 + Math.max(a.id, b.id)) * 2.399963;
    const sign = a.id < b.id ? -1 : 1;
    dx = sign * Math.cos(angle);
    ds = sign * Math.sin(angle);
  }
  const shift = depth * 0.5;
  a.x += dx * shift;
  b.x -= dx * shift;
  a.s += ds * shift;
  b.s -= ds * shift;
  // Share the closing speed, preserving tangential motion for sliding past.
  const closing = (b.vx - a.vx) * dx + (b.vs - a.vs) * ds;
  if (closing > 0) {
    // Equal masses with a small rebound. Count a hard bump for audio and
    // particles, but don't stun runners for normal shoulder contact.
    const impulse = (closing * (1 + 0.06)) / 2;
    a.vx += dx * impulse;
    a.vs += ds * impulse;
    b.vx -= dx * impulse;
    b.vs -= ds * impulse;
    if (closing > C.speed * 0.75 && !a.dive && !b.dive && !a.stun && !b.stun) {
      a.bumps++;
      b.bumps++;
    }
  }
  if (a.dive || a.stun > 0.31) hit(b, -dx * 5, -ds * 5, 3.5, 0.27);
  if (b.dive || b.stun > 0.31) hit(a, dx * 5, ds * 5, 3.5, 0.27);
  return depth;
}

function resolveCrowd(w: World) {
  const people = w.people;
  // One correction can push a neighbour into a third player. Only crowded
  // groups need repeated passes, and these never advance the physics clock.
  for (let pass = 0; pass < 12; pass++) {
    let depth = 0;
    for (let j = 1; j < people.length; j++)
      for (let k = 0; k < j; k++)
        depth = Math.max(depth, collide(people[j], people[k]));
    if (!pass && !depth) return;
    if (depth < 0.001) break;
  }
  // move() sampled the floor before the shove. Drop support immediately,
  // keeping normal coyote time but never carrying riders off a moving pad.
  for (const p of people) {
    if (p.ground < 0 || p.out || p.rank || p.respawn) continue;
    const [tile, y] = surface(w, p.x, p.s);
    if (tile < 0 || Math.abs(y - p.y) > 0.25) p.ground = -1;
    else {
      p.ground = tile;
      p.y = y;
    }
  }
}
export function nextRound(w: World, round: number) {
  const route = w.route,
    map = route[round - 1];
  const playersCount = w.people.filter((p) => !p.out).length;
  const players = w.people
    .filter((p) => !p.out)
    .map(({ id, name, color, bot, seq }, index) => {
      const p = player(id, name, color, bot);
      p.seq = seq;
      p.x =
        map === 1
          ? [-3.6, -5.43, -1.85, -7, 0.04, 2.1, 4.1, 6.18][index % 8]
          : ((index % 5) - 2) * 2.26;
      p.s = map === 1 ? (index < 8 ? 1.54 : -1.75) : index < 5 ? 1 : -1.65;
      if (map !== 1 && round !== 4) {
        const cols = map === 3 ? 6 : 7;
        p.x = ((index % cols) - (Math.min(cols, playersCount) - 1) / 2) * 1.88;
        p.s = 1 - Math.floor(index / cols) * 1.95;
      }
      if (map === 2) {
        p.y = hill(p.s);
        p.x += road(p.s);
      }

      if (round === 4) {
        const a = (index * tau) / playersCount + Math.PI / 6;
        p.x = 6 * Math.sin(a);
        p.s = 6 * Math.cos(a);
        p.ground = map === 8 ? gridIndex(p.x, p.s) : petal(p.x, p.s);
        p.face = a + Math.PI;
      }
      return p;
    });
  Object.assign(w, world(), {
    route,
    people: players,
    finalSeeds: round === 4 ? w.order : [],
    offset: round === 4 ? Math.floor(w.t * 30) % 12 : 0,
    round,
    timer: 3,
    phase: 'ready'
  });
}
export const quota = (w: World) =>
  w.round === 1 ? 10 : w.round === 2 ? 6 : w.round === 3 ? 4 : 1;
export function finish(w: World) {
  const n = quota(w);
  const byProgress = w.people
    .filter((p) => !p.rank)
    .sort((a, b) => b.cp - a.cp || b.best - a.best || a.at - b.at);
  for (const p of byProgress) {
    if (w.order.length < n) p.rank = w.order.push(p.id);
    else p.out = true;
  }
  w.phase = 'score';
  w.timer = 4;
}
export function botInput(w: World, p: Player) {
  // Use only replicated state so prediction and the host make the same mistakes.
  const map = course(w);
  const skill = ((Math.abs(p.id) * 7 + map * 5 + w.round * 3) % 17) / 16;
  if (w.t < 0.14 + (1 - skill) * 0.27) return idle();
  const go = planRoute(w, p);
  const final = w.round === 4;
  const phase = w.t * 1.65 + p.id * 2.4 + w.offset;
  // Occasionally hesitate at takeoff instead of reacting on the perfect tick.
  if (go.j && Math.sin(phase) > (final ? 0.42 : 0.95) + 0.045 * skill)
    go.j = false;

  // Preserve air control and takeoff speed so a slow runner can clear long gaps.
  if (p.ground >= 0 && !go.j) {
    const pace = (map === 1 || map === 2 ? 0.65 : 0.52) + 0.23 * skill;
    const scale = pace / Math.max(1, Math.hypot(go.x, go.s));
    go.x *= scale;
    go.s *= scale;
  }
  return go;
}

function planRoute(w: World, p: Player) {
  const i = idle();
  const aim = (x: number, s: number, jump = false) => {
    const dx = x - p.x,
      ds = s - p.s;
    i.x = dx * 1.45;
    i.s = ds * 1.45;
    i.j = jump && p.ground >= 0;
    return i;
  };
  if (course(w) >= 5) return steerCourse(course(w), w, p, i);
  if (course(w) === 1 && p.cp >= 2) {
    const lane = p.id % 2 ? 1 : -1;
    const start = p.cp === 2 ? 0 : 2;
    const next = ferries.findIndex(
      (z, i) => i >= start && z > p.s + (p.ground >= 0 ? 2.07 : 0.32)
    );
    const z =
      p.cp === 2 && next !== 0 && next !== 1
        ? 74
        : next === -1
          ? 102
          : ferries[next];
    const eta =
      p.ground >= 0
        ? 0.75
        : clamp(
            (p.vy + Math.sqrt(Math.max(0, p.vy ** 2 + 50 * p.y))) / 25,
            0,
            1
          );
    const x = z === 74 || z === 102 ? lane * 3 : boatX(next, w.t + eta, lane);
    const takeoff =
      p.ground === 2
        ? 54.28
        : p.ground === 11
          ? 76.42
          : z === 102
            ? 94.76
            : z - 5.85;
    const go = aim(
      x - p.vx * 0.1,
      z === 102 ? 105 : z,
      p.s >= takeoff ||
        (p.ground === 11 &&
          p.s < 73 &&
          Math.abs(
            p.x * Math.cos(oarAngle(w.t)) - (p.s - 74) * Math.sin(oarAngle(w.t))
          ) < 1.6)
    );
    if (p.ground >= 0) {
      go.s = 3.55;
      go.x = clamp(go.x, -2.1, 2.1);
    } else {
      go.g = p.vy < 1 && z - p.s > eta * 6.8 + 1.42;
      go.s = clamp((z - p.s) * 0.38, 0.22, 1);
      go.x = clamp((x - p.x - p.vx * 0.1) * 0.6, -1, 1);
    }
    return go;
  }
  if (course(w) === 3) {
    const pad = p.ground;
    const pace = ((Math.abs(p.id) * 7) % 11) / 10;
    const bias = ((Math.abs(p.id) % 5) - 2) * 0.42;
    if (deck(pad) && pad !== 18) {
      const edge = cloudPath[pad] + (pad === 4 ? 2.38 : 3.04);
      const dx = drumX(pad + 1, w.t + 0.8) + bias - p.x;
      const go = aim(p.x + dx, edge + 1.5, p.s >= edge);
      const speed =
        (0.26 + (Math.abs(p.id) % 5) * 0.12) /
        Math.max(1, Math.hypot(go.x, go.s));
      if (p.s < edge - 0.56) {
        go.x *= speed;
        go.s *= speed;
      }
      return go;
    }
    if (pad === 18) return aim(bias, 146);
    const target = (pad >= 0 ? pad : p.drum) + 1;
    if (target <= 0 || target >= cloudPath.length) return aim(0, 146);
    const jump = pad > 0 && p.s > cloudPath[pad] + 0.84 - 0.72 * pace;
    const time =
      pad >= 0
        ? 0.78
        : Math.max(
            0,
            (p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 50 * p.y))) / 25
          );
    const x =
      drumX(target, w.t + time) +
      bias * (target > 9 ? 0.46 : 1) -
      crosswind(p.s) * Math.min(0.44, time);
    const go = aim(x - p.vx * 0.115, cloudPath[target] - p.vs * 0.118, jump);
    if (pad >= 0) {
      go.x = clamp(go.x, -0.85, 0.85);
      go.s = 1.65;
      if (p.s < cloudPath[pad] + 0.46 - 0.7 * pace) {
        go.s = 0.125 + 0.15 * pace;
        go.x *= 0.28;
      }
    }
    if (pad < 0 && !deck(target)) {
      const scale = (0.61 + 0.39 * pace) / Math.max(1, Math.hypot(go.x, go.s));
      go.x *= scale;
      go.s *= scale;
    }
    if (
      pad < 0 &&
      cloudPath[target] - p.s > time * (4.1 + 2.55 * pace) + 0.66 &&
      p.vy <= 0
    )
      go.g = true;
    return go;
  }
  if (course(w) === 4) {
    const tile = petal(p.x, p.s),
      bad = warning(w);
    const angle = Math.atan2(p.x, p.s),
      diff = sweepDistance(w, p);
    const candidates = fallOrder(w).filter(
      (v) => !w.dropped.includes(v) && !bad.includes(v)
    );
    const cost = (v: number) => 1 - Math.cos(angle - (v * tau) / 12);
    const next = candidates.sort((a, b) => cost(a) - cost(b))[0];
    const a = (next * tau) / 12 + 0.087 * Math.sin(w.t * 1.64 + p.id),
      r =
        4.5 + (Math.abs(p.id) % 4) * 0.76 + 0.56 * Math.cos(w.t * 1.82 + p.id);
    const risk = bad.includes(tile) || w.dropped.includes(tile);
    const skip =
      w.t > 14 && (Math.floor(w.bar / Math.PI) + Math.abs(p.id) * 3) % 9 === 1;
    return aim(
      Math.sin(a) * r - (w.gust ? w.dir * 1.8 : 0),
      Math.cos(a) * r,
      (diff < turnSpeed(w) * 0.3 + 0.08 && !skip) ||
        risk ||
        (pulse(w) > Math.hypot(p.x, p.s) - 1.62 &&
          pulse(w) < Math.hypot(p.x, p.s))
    );
  }
  if (course(w) === 2) {
    const skill = (Math.abs(p.id) * 13) % 17;
    if (p.s >= 102) {
      const gap = trenches.find((z) => z >= p.s - 2.5);
      const i = swings.findIndex((z) => z >= p.s - 1 && z < p.s + 12);
      let lane = ((Math.abs(p.id) % 5) - 2) * 1.28;
      if (i >= 0) {
        const predicted = pendulum(i, w.t + Math.max(0, swings[i] - p.s) / 7.3);
        lane = predicted.x < road(swings[i]) ? 3.78 : -3.78;
      }
      const near = gap !== undefined && gap - p.s < 5;
      const go = aim(
        road(p.s + 3.8) + (near ? 0 : lane),
        p.s + 4,
        !!gap && p.s > gap - 3.49 && p.s < gap
      );
      go.g = !!gap && near && p.ground < 0;
      return go;
    }
    const balls = fruit(w.t).filter((b) => b.s > p.s - 1.5 && b.s < p.s + 20);
    const lane = balls[0]?.gap ?? ((Math.abs(p.id) % 3) - 1) * 3.8;
    const x = road(p.s + 3.1) + lane;
    if (p.s > 50 && p.s < 63) {
      // Predict the passing blade at the crossing, and move into its free sector.
      const eta = Math.max(0, C.mill - p.s) / C.speed;
      const a = millAngle(w.t + eta);
      const cost = (v: number) =>
        Math.abs(Math.sin(2 * (Math.atan2(v, 3.55) - a))) *
          Math.hypot(v, 3.55) -
        Math.abs(v - p.x) * 0.29 -
        Math.abs(v - lane) * 0.22;
      const safe = [-4.5, -2.75, 0, 2.75, 4.5].sort(
        (a, b) => cost(b) - cost(a)
      )[0];
      const go = aim(
        p.ground < 0 ? p.x : safe,
        p.s + 5,
        p.s > 57.12 && p.s < 59
      );
      go.g = p.ground < 0 && p.s < 61.5;
      return go;
    }
    const go = aim(x, p.s + 5);
    const scale =
      (0.65 + (0.34 * skill) / 16) / Math.max(1, Math.hypot(go.s, go.x));
    go.x *= scale;
    go.s *= scale;
    return go;
  }
  const bias = (((Math.abs(p.id) * 7) % 5) - 2) * 0.49;
  const right = (Math.abs(p.id) - 1) % 8 >= 5;
  if (!p.cp) {
    const path = right
      ? lilies
      : [
          [-3.6, 11],
          [-3.6, 17]
        ];
    if (p.s < 5.2) {
      const go = aim(path[0][0] + bias, 7, p.s > 3.32);
      if (p.s < 2.92) {
        const pace = 0.24 + (0.58 * ((Math.abs(p.id) * 7) % 13)) / 12;
        const scale = pace / Math.max(1, Math.hypot(go.s, go.x));
        go.x *= scale;
        go.s *= scale;
      }
      return go;
    }
    if (!right) {
      const go = aim(-3.6 + bias * 2.2, 24, p.s > 16.65);
      if (p.ground === 3 && p.s < 15.4)
        go.s = 0.35 + (0.35 * (Math.abs(p.id) % 5)) / 4;
      go.x = clamp(go.x, -0.45, 0.45);
      return go;
    }
    const n = lilies.findIndex(([, s]) => s > p.s + 2.32);
    const [x, s] = lilies[n] ?? [3, 24];
    if (n >= 0 && w.t - w.pads[n] < 2.78 && p.ground >= 4) {
      const pad = lilies[p.ground - 4];
      const go = aim(
        pad[0] + Math.sin(w.t * 3 + p.id) * 0.88,
        pad[1] + 0.56,
        true
      );
      go.g = true;
      return go;
    }
    return aim(x + bias * 0.72, s, p.s > s - 5.23);
  }
  if (p.ground === 1 && p.s < 26.25) {
    const go = aim(-1.8 + bias, 27.8);
    const pace = Math.abs(waveX(w.t) + 3) < 1.9 ? 0.24 : 0.39;
    const scale = pace / Math.max(1, Math.hypot(go.x, go.s));
    go.x *= scale;
    go.s *= scale;
    return go;
  }
  if (p.s < 28.75) return aim(-1.8 + bias, 30, p.s > 26.5);
  const [x, s] = stones.find(
    ([, s]) => s > p.s + (p.ground >= 0 ? 2 : 0.05)
  ) ?? [1, 50];
  const go = aim(
    x + bias,
    s,
    p.s > s - 5.72 || (waveX(w.t) - p.x > -2 && waveX(w.t) < p.x)
  );
  if (p.s >= 46) return aim(1, 54, p.s < 47);
  if (p.ground < 0 && p.vy < 2) {
    go.s = clamp((s - p.s) / 2.9, -0.35, 0.94);
    go.x = clamp((x + bias - p.x) / 2.8, -0.8, 0.8);
  }
  return go;
}
export function tick(w: World, inputs: Map<number, Input>, preview = false) {
  if (w.phase === 'lobby' || w.phase === 'end') return;
  w.timer -= C.dt;
  if (w.phase === 'score') {
    if (w.timer <= 0) nextRound(w, w.round + 1);
    return;
  }
  if (w.phase === 'ready') {
    if (w.timer < 0.001) {
      w.phase = 'run';
      w.timer = C.race;
    }
    return;
  }
  const actions = w.people.map((p) =>
    p.bot ? botInput(w, p) : (inputs.get(p.id) ?? idle())
  );
  for (let sub = 0; sub < 2; sub++) {
    const h = C.dt / 2;
    const before = w.people.filter((p) => !p.out);
    machines(w, h);
    w.people.forEach((p, j) => {
      const i = actions[j];
      move(w, p, i, h);
      p.seq = i.seq;
      i.j = i.d = false;
      if (
        !p.rank &&
        p.cp === 3 &&
        w.round < 4 &&
        p.s >= lines[course(w)] &&
        p.ground === (course(w) === 1 ? 22 : course(w) === 3 ? 18 : 0) &&
        w.order.length < quota(w)
      )
        p.rank = w.order.push(p.id);
    });
    resolveCrowd(w);
    if (!preview && w.round === 4 && resolveFinal(w, before)) return;
  }
  if (
    !preview &&
    w.round !== 4 &&
    (w.timer < 0.001 || w.order.length === quota(w))
  )
    finish(w);
}
export type Seat = Pick<Player, 'id' | 'name' | 'color'> & { online: boolean };
export type Snapshot = { code: string; host: number; seats: Seat[]; w: World };

function startBoard(w: World, players: Player[], duel: boolean) {
  Object.assign(w, {
    duel,
    phase: 'ready',
    timer: 3,
    t: 0,
    bar: w.redo * 0.63,
    dropped: [],
    clock: 3.5,
    fallAt: 0,
    tip: 0,
    gust: 0,
    offset: duel ? 3 * players.reduce((sum, p) => sum + (p.crowns ?? 0), 0) : 0
  });
  // A tied Neon Grid round needs a different wave and tile sequence on replay.
  if (course(w) === 8) w.offset += w.redo;
  players.forEach((p, i) => {
    const a = (i * tau) / players.length + Math.PI / 2;
    const x = 5.7 * Math.sin(a),
      s = 5.7 * Math.cos(a);
    Object.assign(p, player(p.id, p.name, p.color, p.bot), {
      seq: p.seq,
      crowns: p.crowns ?? 0,
      x,
      s,
      face: a + Math.PI,
      ground: course(w) === 8 ? gridIndex(x, s) : petal(x, s)
    });
  });
}
export function resolveFinal(w: World, before: Player[]) {
  const left = w.people.filter((p) => !p.out);
  // End the four-player board at two survivors. If several fall on
  // the same substep, replay the tie rather than picking a seat by index.
  if (
    !w.duel &&
    w.people.length >= 3 &&
    left.length <= 2 &&
    before.length >= 3
  ) {
    if (left.length < 2) {
      w.redo++;
      startBoard(w, before, false);
    } else {
      // Only runners lost on this step can take bronze. Break a simultaneous
      // fall by the previous race's finish order, independent of seat order.
      const fallen = before.filter((p) => p.out);
      const bronze = w.finalSeeds.find((id) => fallen.some((p) => p.id === id));
      w.order = [bronze ?? fallen[0].id];
      startBoard(w, left, true);
    }
    return true;
  }
  if (w.duel && left.length <= 1) {
    if (!left.length) w.redo++;
    else left[0].crowns++;
    if (!left.length || left[0].crowns < 2) {
      startBoard(w, before, true);
      return true;
    }
  }
  if (left.length > 1) return false;
  if (left.length === 1) {
    const champion = left[0];
    w.winner = champion.id;
    Object.assign(
      champion,
      player(champion.id, champion.name, champion.color, champion.bot),
      { crowns: champion.crowns }
    );
    const runnerUp = before.find((p) => p.id !== champion.id);
    if (runnerUp) w.order.unshift(runnerUp.id);
    w.order.unshift(champion.id);
    for (const p of w.people) p.rank = w.order.indexOf(p.id) + 1;
    w.phase = 'end';
    return true;
  }
  if (course(w) === 8) {
    startBoard(w, before, w.duel);
    return true;
  }
  w.offset = 0;
  w.dropped = dropOrder.slice(0, 10);
  w.tip = w.gust = w.bar = 0;
  w.redo++;
  before.forEach((p, j) => {
    const a = (((j % 2) + 5) * tau) / 12,
      r = 4 + Math.floor(j / 2) * 1.45;
    Object.assign(p, player(p.id, p.name, p.color, p.bot), {
      x: r * Math.sin(a),
      s: r * Math.cos(a),
      ground: (j % 2) + 5
    });
  });
  return true;
}
export const dropOrder = [0, 11, 1, 10, 2, 9, 3, 8, 4, 7, 5, 6];
export const petal = (x: number, s: number) =>
  (Math.round((Math.atan2(x, s) * 12) / tau) + 12) % 12;
export const warning = (w: World) =>
  w.dropped.length >= 10 || w.clock > C.warning + 1e-6
    ? []
    : fallOrder(w)
        .slice(w.dropped.length, w.dropped.length + 2 - (w.dropped.length % 2))
        .map((i) => (i + w.offset) % 12);
export const hill = (s: number) => s * 0.108;
export const road = (s: number) =>
  s > 40 && s < 74
    ? 0
    : 5.45 * Math.sin(((s > 40 ? s - 74 : s) * Math.PI) / 20) ** 3;
export const ramp = (s: number) => 3.25 * clamp((74 - s) / 11, 0, 1);
export const fan = (t: number) => t % C.fan < 3.15;
export const millAngle = (t: number) => (t * Math.PI) / 4;
export function fruitLift(s: number) {
  const u = (s - C.mill) / C.gap;
  return Math.max(0, 1 - u * u) * 0.48;
}
export function fruit(t: number) {
  const distance = C.roll * C.fruitPeriod;
  const offset = 60 + C.roll - (t % C.fruitPeriod) * C.roll;
  const balls = [];
  for (let i = -2; i <= 2; i++) {
    const s = offset + i * distance;
    if (s < 0 || s > 100) continue;
    const gap = (Math.floor(t / C.fruitPeriod) + i) % 2 === 0 ? -4.44 : 4.44;
    for (const lane of [0, -gap]) balls.push({ x: road(s) + lane, s, gap });
  }
  return balls;
}
