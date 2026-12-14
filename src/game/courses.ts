import type { World, Player, Input } from './sim.ts';

// A round controls the elimination quota. The room's route controls its physics.
export const races = [1, 2, 3, 5, 6, 7];
export const finals = [4, 8];
export const course = (w: World) => w.route[w.round - 1];
export function drawRoute(previous: number[] = [], random = Math.random) {
  const pick = (a: number[]) => a[Math.floor(random() * a.length)];
  const route: number[] = [];
  for (let i = 0; i < 3; i++) {
    const pool = races.filter(
      (id) => !route.includes(id) && id !== previous[i]
    );
    // Make a rematch change the set of races as well as the opener.
    const fresh = pool.filter((id) => !previous.includes(id));
    route.push(pick(i === 0 && fresh.length ? fresh : pool));
  }
  return [...route, pick(finals)];
}

export const stations = [0, 38, 76, 114, 152];
export const belts = [9, 25, 46, 64, 86, 101, 122, 140];
export const presses = [14, 31, 51, 69, 91, 107, 127, 146];
export const gaps = [
  [20, 23],
  [56, 60],
  [96, 99.5],
  [132, 136.5]
];
export const beltDirection = (i: number) => (i % 2 ? 1 : -1);
export const beltSpeed = (i: number) => beltDirection(i) * (3.7 + i * 0.34);
export const piston = (i: number, lane: number, t: number) => {
  const wave = Math.sin(
    t * (1.86 + i * 0.13) + i * 1.37 + (lane * 2 * Math.PI) / 3
  );
  return 0.045 + 3.64 * Math.max(0, Math.min(1, wave * 1.85 + 0.69));
};

export const gates = [12, 26, 48, 62, 85, 99, 121, 135, 146];
export const iceGap = (i: number) => (i < 3 ? 2.6 : i < 6 ? 2.2 : 1.94);
export const gateX = (i: number, t: number) =>
  (i % 2 ? 1 : -1) *
  (i < 2 ? 3.35 : 2.85 + 1.42 * Math.sin(1.52 * t + i * 2.1));
export const snowRows = [20, 33, 55, 69, 92, 106, 128, 141];
export const snowX = (i: number, t: number) =>
  (((t * (6.6 + i * 0.47) + i * 3.13) % 21) - 10.5) * (i % 2 ? 1 : -1);
export const frost = (s: number) =>
  s > 6 && s < 149 && Math.abs(s - Math.round(s / 38) * 38) > 3.6;

// Orbital shuttles traverse the rails between each pair of stations.
export const shuttles = stations
  .slice(0, -1)
  .flatMap((z, k) => [z + 10, z + 19, z + 28].map((s, j) => ({ s, k, j })));
export const shuttleX = (i: number, t: number) =>
  Math.sin(t * (0.95 + 0.045 * i) + i * 1.7) * (i < 3 ? 2.8 : 3.55);
export const shuttleWidth = (i: number) => (i < 3 ? 4.4 : i < 8 ? 3.75 : 3.25);
export const laserY = (i: number, t: number) =>
  0.42 + 2.35 * Math.max(0, Math.sin(2.8 * t + i));
export function raceTile(id: number, x: number, s: number, t: number) {
  if (s < -6 || s > 159) return -1;
  if (id === 7) {
    if (
      stations.some(
        (z) => Math.abs(s - z) < (z === 0 || z === 152 ? 6 : 4.6)
      ) &&
      Math.abs(x) < 7.6
    )
      return 0;
    const i = shuttles.findIndex(({ s: z }) => Math.abs(s - z) < 3.1);
    return i >= 0 && Math.abs(x - shuttleX(i, t)) < shuttleWidth(i)
      ? i + 1
      : -1;
  }
  if (Math.abs(x) > 7.5 || (id === 5 && gaps.some(([a, b]) => s > a && s < b)))
    return -1;
  return 0;
}

// Each beat removes a ring of squares or alternating lanes. Blue tiles
// are safe, amber counts down, and pink indicates the last half-second.
export const tileSide = 2.65;
export const grid = Array.from({ length: 49 }, (_, i) => ({
  x: (i % 7) - 3,
  s: Math.floor(i / 7) - 3
}));
export const gridIndex = (x: number, s: number) => {
  const a = Math.round(x / tileSide),
    b = Math.round(s / tileSide);
  return Math.max(Math.abs(a), Math.abs(b)) > 3 ? -1 : a + 3 + (b + 3) * 7;
};
export function sinkTime(i: number, w: World) {
  const { x, s } = grid[i];
  const ring = Math.max(Math.abs(x), Math.abs(s));
  if (ring === 0) return Infinity;
  const side = (x + 2 * s + 24 + w.offset) % 3;
  const beat = (3 - ring) * 3 + side;
  return (w.duel ? 3.2 : 4.5) + beat * (w.duel ? 1.22 : 1.85);
}
export const surge = (w: World) => {
  const period = w.duel ? 2.24 : 3.1;
  const n = Math.floor(w.t / period);
  const direction = (n + w.offset) % 4;
  const sign = direction < 2 ? 1 : -1;
  const speed = 24 / period;
  return {
    axis: direction % 2 ? 'x' : 's',
    sign,
    pos: sign * ((w.t % period) * speed - 12),
    speed
  } as const;
};
export function tileRisk(w: World, p: Player) {
  const wave = surge(w),
    i = gridIndex(p.x, p.s);
  const delta = (p[wave.axis] - wave.pos) * wave.sign;
  return (
    i < 0 ||
    sinkTime(i, w) - w.t < 1.35 ||
    (delta >= -0.4 && delta < wave.speed * 0.52)
  );
}

type Strike = (
  p: Player,
  vx: number,
  vs: number,
  vy: number,
  lock: number
) => void;
export function hazards(id: number, w: World, p: Player, hit: Strike) {
  const { s, x, y } = p;
  if (id === 8) {
    const wave = surge(w);
    if (y < 0.83 && y > -0.48 && Math.abs(p[wave.axis] - wave.pos) < 0.66) {
      const v = wave.sign * (w.duel ? 10.8 : 9.3);
      hit(p, wave.axis === 'x' ? v : 0, wave.axis === 's' ? v : 0, 3.7, 0.39);
    }
    if (y < -4) p.out = true;
    return;
  }
  if (id === 5) {
    presses.forEach((z, i) => {
      if (Math.abs(z - s) > 1.39 || y < -0.9) return;
      for (let lane = -1; lane <= 1; lane++) {
        if (Math.abs(x - lane * 5) < 2.69 && y + 1.33 > piston(i, lane, w.t))
          hit(p, (x - lane * 5) * 2, -7, 3.7, 0.43);
      }
    });
  } else if (id === 6) {
    gates.forEach((z, i) => {
      if (
        Math.abs(z - s) < 0.77 &&
        y > -0.48 &&
        Math.abs(x - gateX(i, w.t)) > iceGap(i) - 0.4
      ) {
        // A missed gate must be retried even during knockback immunity.
        p.s = z - 0.79;
        p.vs = Math.min(0, p.vs);
        hit(p, Math.sign(gateX(i, w.t) - x) * 5, -4.5, 2.7, 0.24);
      }
    });
    snowRows.forEach((z, i) => {
      if (
        Math.abs(z - s) < 1.5 &&
        Math.hypot(x - snowX(i, w.t), s - z, y - 0.25) < 1.37
      )
        hit(p, i % 2 ? -9 : 9, -3, 4, 0.42);
    });
  } else {
    for (let i = 1; i < 4; i++) {
      if (
        Math.abs(s - stations[i]) < 0.63 &&
        y < laserY(i, w.t) + 0.14 &&
        y + 1.28 > laserY(i, w.t) - 0.14
      )
        hit(p, 0, -5.3, 4, 0.33);
    }
  }
  if (y < -2.45) {
    p.respawn = 0.69;
    p.bumps++;
  }
}

export function steerCourse(id: number, w: World, p: Player, a: Input) {
  const { x, s } = p,
    time = w.t;
  const lane = (Math.abs(p.id) % 3) - 1;
  const aim = (tx: number, ts: number, jump = false) => {
    a.x = tx - x - 0.11 * p.vx;
    a.s = ts - s;
    a.j = jump && p.ground >= 0;
    return a;
  };
  if (id === 5) {
    const i = presses.findIndex((z) => z > s - 0.9);
    const target =
      i < 0
        ? 0
        : ([lane, 0, -1, 1].find(
            (l) => piston(i, l, time + Math.max(0, presses[i] - s) / 7.5) > 2.2
          ) ?? 0);
    const gap = gaps.find(([lo, hi]) => lo - s < 1.08 && s < hi);
    if (gap) {
      a.g = p.ground < 0;
      return aim(x, gap[1] + 4, true);
    }
    return aim(target * 4.85, s + Math.max(3, (presses[i] ?? 165) - s));
  }
  if (id === 6) {
    const i = gates.findIndex((z) => z > s - 0.15);
    const dx = i < 0 ? 0 : gateX(i, time + Math.max(0, gates[i] - s) / 7);
    const reaction = ((Math.abs(p.id) * 7) % 17) / 17;
    const danger = snowRows.some(
      (z, j) =>
        z > s &&
        z - s < 2.96 - reaction * 1.97 &&
        Math.abs(snowX(j, time + 0.28 - reaction * 0.24) - x) < 3.4
    );
    return aim(
      dx + lane * 0.71 + Math.sin(time * 2.6 + p.id) * reaction * 2.48,
      Math.max(s + 1.3, gates[i] ?? 158),
      danger
    );
  }
  if (id === 7) {
    if (s >= 147) return aim(0, 157);
    const target = shuttles.findIndex(
      (v) => v.s > s + (p.ground >= 0 ? 3.2 : 0)
    );
    const dock =
      stations.find((z) => z > s + (p.ground >= 0 ? 4.65 : 0)) ?? 152;
    const z = target < 0 ? dock : Math.min(shuttles[target].s, dock);
    const flying = p.ground < 0;
    const eta = flying
      ? Math.max(
          0.025,
          (p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 50 * p.y))) / 25
        )
      : 0.82;
    const tx =
      z === dock ? lane * 1.3 : shuttleX(target, time + eta) + lane * 0.69;
    const laser = stations.findIndex(
      (k) => k > 0 && k < 152 && s < k && s > k - 2.5
    );
    const takeoff = z - s <= (z === dock ? 7.99 : p.ground === 0 ? 6.8 : 7.23);
    a.g = flying && z - s > 2.4;
    return aim(
      tx,
      z + 1,
      takeoff || (laser >= 0 && laserY(laser, time + 0.26) < 1.45)
    );
  }
  const wave = surge(w);
  const i = gridIndex(x, s);
  const risk = i < 0 || sinkTime(i, w) - time < 1.25;
  const angle = time * 0.75 + p.id * 1.6;
  const r = Math.max(0.15, 5.5 - time * 0.35);
  let best = Infinity,
    target = 24;
  grid.forEach((v, j) => {
    if (sinkTime(j, w) - time < 1.6) return;
    const cost =
      Math.hypot(v.x * tileSide - x, v.s * tileSide - s) * 0.29 +
      Math.hypot(
        v.x * tileSide - Math.cos(angle) * r,
        v.s * tileSide - Math.sin(angle) * r
      );
    if (cost < best) {
      best = cost;
      target = j;
    }
  });
  const dist = (p[wave.axis] - wave.pos) * wave.sign;
  const players = w.people.filter((v) => !v.out);
  const miss =
    players[
      (Math.floor(time / (w.duel ? 2.24 : 3.1)) + w.offset + w.redo) %
        players.length
    ];
  const late = time > (w.duel ? 8 : 12) && miss === p;
  return aim(
    grid[target].x * tileSide,
    grid[target].s * tileSide,
    risk || (!late && dist >= 0 && dist < wave.speed * 0.31)
  );
}
