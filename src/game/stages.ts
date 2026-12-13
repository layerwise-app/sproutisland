import { halo } from './atmosphere.ts';
import { mineral, tuft, blade, villa } from './scenery.ts';
import {
  T,
  mesh,
  group,
  rod,
  cyl,
  ball,
  box,
  ring,
  blob,
  batch,
  geom,
  flower
} from './art.ts';
import { orange } from './orange.ts';
import { cloud, sea, rng, bunting, tree } from './island.ts';
import {
  swings,
  trenches,
  inTrench,
  pendulum,
  swingAngle,
  pulse,
  road,
  hill,
  ramp,
  fruit,
  fruitLift,
  millAngle,
  fan,
  tau,
  secondSweep,
  warning,
  clamp,
  C,
  type World
} from './sim.ts';
type G = T.Object3D;
const cream = '#ffefd8',
  red = '#f94132',
  gold = '#ffc112',
  milk = '#fffdf0',
  aqua = '#14cfb8';
function crossing(fixed: G) {
  const base = hill(C.mill),
    height = base + C.spindle;
  const oak = '#975029',
    edge = '#e4974c',
    metal = '#394860';
  // The axle runs from the hub back to the bearing on the timber gantry.
  const z = -C.mill - 2.7;
  box(fixed, oak, 0, height, z, 17.2, 0.98, 1.04, 0.14);
  box(fixed, edge, 0, height + 0.51, z, 17.7, 0.2, 1.25, 0.072);
  rod(fixed, metal, 0, height, z - 0.55, 0, height, -C.mill, 0.352);
  rod(fixed, gold, 0, height, z + 0.42, 0, height, z + 0.83, 0.59);
  for (const k of [-1, 1]) {
    const x = k * 7.43;
    box(fixed, '#db9863', x, base - 0.24, z, 1.42, 1.94, 1.72, 0.17);
    box(fixed, cream, x, base + 0.64, z, 1.63, 0.33, 1.95);
    box(fixed, oak, x, base + 3.04, z, 0.87, 5.83, 0.88);
    box(fixed, edge, x, base + 3.04, z + 0.44, 0.54, 5.78, 0.08);
    rod(fixed, oak, x, base + 3.22, z, k * 4.82, height, z, 0.31);
    for (const h of [1, 3.35, 5.6]) {
      box(fixed, metal, x, base + h, z, 1.04, 0.39, 1.08);
      ball(fixed, gold, x, base + h, z + 0.56, 0.103);
    }
    const s = C.mill + k * (C.gap + 0.14);
    box(fixed, '#ad5429', 0, hill(s) - 3.06, -s, 14.01, 6, 0.3);
    box(fixed, edge, 0, hill(s) - 0.28, -s, 14, 0.55, 0.31, 0.05);
    for (let j = -8; j <= 8; j++) {
      box(
        fixed,
        j % 2 ? '#ffb311' : milk,
        j * 0.82,
        hill(s) + 0.024,
        -s,
        0.825,
        0.063,
        0.34,
        0.024
      );
    }
  }
  for (const x of [-4.3, 0, 4.3]) {
    for (const k of [-1, 1]) {
      for (const offset of [2.33, 3.1]) {
        const s = C.mill - offset;
        box(
          fixed,
          milk,
          x + k * 0.428,
          hill(s) + 0.041,
          -s,
          1.12,
          0.077,
          0.24,
          0.03
        ).rotation.set(0.108, -k * 0.49, 0);
      }
    }
  }
}

function windmill(g: G, x: number, y: number, z: number, scale: number) {
  const hub = group(g, x, y, z);
  hub.scale.setScalar(scale);
  ball(hub, gold, 0, 0, 0.16, 0.92, 0.92, 0.73, 26);
  cyl(hub, '#d14528', 0, 0, 0, 1, 0.54).rotation.x = Math.PI / 2;
  for (let j = 0; j < 4; j++) {
    const blade = group(hub);
    blade.rotation.z = (j * Math.PI) / 2;
    box(blade, red, 0, 2.97, 0, 1.32, 5, 0.49, 0.16);
    for (const k of [-1, 1])
      box(blade, '#cb3a22', k * 0.64, 3.1, 0.244, 0.11, 4.3, 0.073, 0.029);
    for (let i = 0; i < 5; i++)
      box(
        blade,
        i % 2 ? milk : red,
        0,
        5.51 + i * 0.56,
        0,
        1.51,
        0.61,
        0.52,
        0.11
      );
  }
  for (let i = 0; i < 8; i++)
    ball(
      hub,
      cream,
      0.74 * Math.sin((i * tau) / 8),
      0.74 * Math.cos((i * tau) / 8),
      0.611,
      0.072
    );
  batch(hub);
  return hub;
}
// Follow the collision spline so the grass never breaks through the track on
// hairpin bends. All trees and plantings sample this same height function.
function terraces(g: G) {
  const rng1 = rng(178);
  for (const k of [-1, 1]) {
    const xyz = [],
      faces = [],
      uvs = [];
    const elevation = (d: number, s: number) => {
      const rise = clamp((d - 7.25) * 0.24, 0, 1);
      const verge = 0.48 + Math.sin(s * 1.41) * 0.105;
      const grade = k === 1 ? 0.42 : -0.28;
      // Clear the raised fan shortcut and keep a lip next to its far edge.
      const cut = k === 1 ? clamp(Math.min(s - 40, 76 - s) * 0.5, 0, 1) : 0;
      const band = Math.max(0, d - 7.6);
      return (
        hill(s) +
        verge +
        grade * band +
        (Math.sin(s * 0.6 + d * 0.7) * 0.37 + Math.cos(s * 0.43) * 0.26) *
          rise -
        cut * Math.max(0, 1 - (d - 12) * 0.42) * (d >= 12 ? 4 : 4.32)
      );
    };
    const steps = 34;
    for (let j = 0; j <= 450; j++) {
      const s = j * 0.5 - 7;
      for (let q = 0; q <= steps; q++) {
        const d = 7.22 + q * 0.5;
        const x = road(s) + k * d;
        xyz.push(x, elevation(d, s), -s);
        uvs.push(d * 0.14, s * 0.14);
        if (q && j) {
          const a = j * (steps + 1) + q;
          if (k > 0)
            faces.push(
              a - steps - 2,
              a - steps - 1,
              a,
              a - steps - 2,
              a,
              a - 1
            );
          else
            faces.push(
              a - steps - 2,
              a,
              a - steps - 1,
              a - steps - 2,
              a - 1,
              a
            );
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    mesh(g, geo, mineral('#93c835', 'grass'), 0, 0, 0);
    for (let i = 0; i < 216; i++) {
      const s = i - 4;
      if ((k === 1 && s > 39 && s < 77) || Math.abs(s - 60) < 2.2) continue;
      const d = 7.62 + rng1() * 0.41;
      const x = road(s) + k * d,
        y = elevation(d, s);
      ball(
        g,
        i % 3 ? '#79b71c' : '#589c21',
        x,
        y - 0.054,
        -s,
        0.66,
        0.43,
        0.85,
        12
      );
      tuft(g, x, y + 0.113, -s, 0.57 + rng1() * 0.57, i);
      if (i % 2 === 0)
        for (let j = 0; j < 3; j++)
          flower(
            g,
            x - k * 0.32,
            y + 0.48 + rng1() * 0.14,
            -s + j * 0.23,
            0.103 + rng1() * 0.066,
            j === 1 ? '#fff5dc' : '#ffcd21'
          ).rotation.x = -0.53;
      if (i % 8 === 0 && s < 110)
        tree(
          g,
          road(s) + k * 9.75,
          elevation(9.75, s) - 0.17,
          -s,
          1.38 + rng1() * 0.38,
          true
        );
    }
    if (k === 1)
      for (let j = 0; j < 19; j++) {
        const s = j * 6 - 3;
        tree(g, road(s) + 16.5, elevation(16.5, s) - 0.2, -s, 1.87, true);
        for (let q = 0; q < 9; q++) {
          const u = 11.8 + rng1() * 4.5,
            v = s + rng1() * 6;
          if (v > 39 && v < 77) continue;
          tuft(g, road(v) + u, elevation(u, v) - 0.044, -v, 0.99, q + j);
        }
      }
  }
}

export function orchard(g: G, fine = true, camera?: T.Camera) {
  const fixed = group(g),
    rand = rng();
  const ocean = sea(g, -5, false, fine);
  for (let j = 0; j < 24; j++) {
    const x = Math.sin(j) * 56,
      s = 44 + 77 * Math.cos(j);
    cloud(
      fixed,
      Math.abs(x) < 19 && s > 60 ? x + 29 : x,
      14 + 6 * Math.sin(j * 5),
      -s,
      3,
      '#ffe7cc'
    );
    if (j % 3 === 0) ball(fixed, '#dcac7b', x, -4, -s, 7, 6, 7);
  }
  ball(fixed, '!#fff7bc', -31, 12, -72, 3.58, 3.58, 3.58, 56);
  halo(g, -31, 12, -72, 4.7);
  const coast = group(g);
  // Terraced citrus groves on the high bank and a village below the road.
  for (let i = 0; i < 15; i++) {
    const s = i * 8;
    const x = -25 - rand() * 8;
    const y = hill(s) - 3.7 + rand() * 1.26;
    ball(coast, '#e09b66', x, y - 4.45, -s, 10, 5.4, 9, 22);
    ball(coast, '#9ac038', x, y - 0.61, -s, 8, 1.78, 7, 22);
    villa(coast, x, y + 0.98, -s, 0.88 + rand() * 0.73, i);
    villa(coast, x + 3.6, y + 0.54, -s + 1.7, 1, i + 1);
    for (let j = 0; j < 5; j++) {
      const u = road(s) + 19 + rand() * 4;
      ball(
        coast,
        '#477f29',
        u,
        hill(s) + 5.2 + rand() * 1.6,
        -s + j * 1.4,
        0.75,
        2.72,
        0.75,
        14
      );
      ball(
        coast,
        '#317539',
        x + 3 - j * 1.4,
        y + 1.76,
        -s - 2.23,
        0.61,
        1.82,
        0.61,
        14
      );
    }
  }
  batch(coast, false);
  terraces(fixed);

  const texCoords = [],
    coords = [],
    idx = [],
    colors = [];
  // Continuous ribbon, with the same centerline as the collision surface.
  for (let i = 0; i <= 864; i++) {
    const s = -5 + i * 0.25,
      x = road(s),
      y = hill(s);
    for (const b of [-7, -6.63, -6.5, -2.32, -2.26, 2.26, 2.32, 6.5, 6.63, 7]) {
      coords.push(x + b, y, -s);
      texCoords.push(b * 0.37, s * 0.37);
      colors.push(
        ...new T.Color(
          Math.abs(b) === 7 ? '#ffce8d' : s > 102 ? '#ffad74' : '#ff985b'
        ).toArray()
      );
    }
    if (!inTrench(s - 0.125) && i > 0 && Math.abs(s - 0.125 - C.mill) > C.gap)
      for (let j = 0; j < 9; j++) {
        const a = (i - 1) * 10 + j;
        idx.push(a, a + 1, a + 10, a + 1, a + 11, a + 10);
      }
    if (!inTrench(s) && i % 4 === 0 && Math.abs(s - C.mill) > C.gap) {
      for (const k of [-1, 1]) {
        if (k === 1 && s > 41 && s < 75) continue;
        const m = box(
          fixed,
          mineral(i % 12 ? '#ffeacb' : '#fed5a5'),
          x + k * 7.13,
          y - 0.16,
          -s,
          0.64,
          1.62,
          1.74,
          0.12,
          1
        );
        m.rotation.y = -Math.atan(road(s + 0.5) - road(s - 0.5));
      }
      if (i % 12 === 0 && trenches.every((z) => Math.abs(z - s) > 9)) {
        if (Math.abs(s - C.mill) > 8)
          ball(fixed, '#de9964', x + 1, y - 4.1, -s, 9.65, 3.95, 6.5);
        else {
          const bank = s < C.mill ? C.mill - 5 : C.mill + 5;
          box(
            fixed,
            '#d08051',
            0,
            hill(bank) - 3.7,
            -bank,
            14,
            6.1,
            6.96,
            0.37
          );
        }
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(texCoords, 2));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  mesh(fixed, geometry, mineral('#fffaf2', 'path'), 0, 0, 0);
  for (const k of [-2.31, 2.31, -6.43, 6.43]) {
    for (let s = -5; s < 211; s += 0.5) {
      if (
        inTrench(s + 0.25) ||
        Math.abs(s + 0.25 - C.mill) < C.gap ||
        (Math.abs(k) < 3 && s % 3 >= 1.5)
      )
        continue;
      rod(
        fixed,
        '#ffd2a2',
        road(s) + k,
        hill(s),
        -s,
        road(s + 0.5) + k,
        hill(s + 0.5),
        -s - 0.5,
        Math.abs(k) > 3 ? 0.058 : 0.031
      );
    }
  }
  for (const s of [36, 102, 154, 204]) {
    const line = group(fixed, road(s), hill(s) + 0.018, -s);
    for (let j = -9; j <= 9; j++)
      box(
        line,
        j % 2 ? milk : gold,
        j * 0.69,
        0.01,
        0,
        0.69,
        0.043,
        0.42,
        0.009,
        1
      );
    bunting(line, 6.6, 0, 7.46);
  }
  cyl(fixed, cream, road(209), hill(209) + 2.5, -209, 2.68, 5.65, 1.54);
  cyl(fixed, red, road(209), hill(209) + 6.5, -209, 2.1, 2.72, 0.07);
  const top = windmill(g, road(209), hill(209) + 4.2, -206, 0.68);
  const press = applePass(fixed, g, camera);
  crossing(fixed);
  const hub = windmill(g, 0, hill(C.mill) + C.spindle, -C.mill, 1);
  const oranges = Array.from({ length: 8 }, () => {
    const a = orange(g),
      shadow = blob(g, 0, 0, 0, 1.6, 1.44);
    shadow.rotation.x += 0.108;
    const spray = Array.from({ length: 11 }, () =>
      ball(g, '#fff7dd', 0, 0, 0, 0.1, 0.1, 0.1, 9)
    );
    return { a, shadow, spray };
  });
  for (let s = 51; s < 74; s++) {
    const y = hill(s) + ramp(s);
    const wall = box(fixed, '#ebba80', 9.66, y - 2.06, -s, 6, 4, 1.26, 0.113);
    wall.rotation.x = s >= 63 ? -0.184 : 0.108;
    for (let j = 0; j < 5; j++)
      box(
        fixed,
        mineral(j % 2 ? '#ffe4bd' : '#ffdeb6'),
        6.67,
        y - 0.47 - j * 0.824,
        -s + (j % 2) * 0.45,
        0.24,
        0.82,
        1,
        0.058,
        1
      ).rotation.x = wall.rotation.x;
    if (s % 2 === 0)
      for (let j = 0; j < 6; j++) {
        blade(
          fixed,
          6.49,
          y - 0.062 - j * 0.149,
          -s + Math.cos(j * 23) * 0.085,
          0.43 - j * 0.023,
          -Math.PI / 2 + j * 3,
          2.22,
          j % 3
        );
      }

    box(
      fixed,
      '#ffe1a6',
      9.66,
      y - 0.09,
      -s,
      6.02,
      0.18,
      1.12,
      0.06
    ).rotation.x = wall.rotation.x;
  }
  const target = group(fixed, 9.3, hill(59) + ramp(59) + 0.095, -59);
  target.rotation.x = 0.108;
  cyl(target, aqua, 0, 0, 0, 2.2, 0.14);
  ring(target, milk, 0, 0.077, 0, 1.69, 0.155);
  ring(target, milk, 0, 0.077, 0, 0.65, 0.186);
  const platform = group(fixed, 6, hill(45.5), -45.5);
  platform.rotation.x = 0.108;
  box(platform, aqua, 1.05, -0.26, 0, 7.88, 0.55, 7.28, 0.2);
  cyl(platform, '#126878', 0, 0.035, 0, 2.17, 0.097);
  ring(platform, milk, 0, 0.108, 0, 2.14, 0.13);
  for (let j = 0; j < 3; j++)
    ring(platform, '#145967', 0, 0.29, 0, 0.56 + j * 0.65, 0.034);
  for (let j = 0; j < 12; j++) {
    const t = (j * tau) / 12;
    rod(
      platform,
      '#145967',
      0,
      0.283,
      0,
      Math.sin(t) * 2.05,
      0.282,
      Math.cos(t) * 2.05,
      0.024
    );
    ball(platform, gold, Math.sin(t) * 2.16, 0.23, Math.cos(t) * 2.16, 0.058);
  }
  for (const k of [-1, 1])
    box(platform, milk, k * 0.59, 0.03, 2.8, 1.5, 0.029, 0.34).rotation.y =
      -k * 0.52;
  const rotor = group(g, 6, hill(45.5) + 0.159, -45.5),
    spins = group(rotor);
  rotor.rotation.x = 0.108;
  for (let i = 0; i < 5; i++) {
    const blade = group(spins);
    blade.rotation.y = (tau * i) / 5;
    ball(blade, cream, 1, 0, 0, 0.95, 0.095, 0.36);
  }
  cyl(spins, gold, 0, 0.068, 0, 0.35, 0.21);
  cyl(platform, cream, 3, 1.56, 0, 0.06, 3.17);
  const flag = group(g, 9, hill(45.5) + 3.12, -45.5);
  for (let i = 0; i < 5; i++)
    cyl(
      flag,
      i % 2 ? milk : red,
      0,
      0,
      -0.36 * i,
      0.39 - i * 0.047,
      0.37,
      0.44 - i * 0.047
    ).rotation.x = Math.PI / 2;
  const gusts = Array.from({ length: 6 }, () =>
    ring(g, '!#dffffa', 6, 6, -45, 1.65, 0.023)
  );
  batch(fixed);
  return (w: World) => {
    ocean(w.t);
    press(w.t);
    hub.rotation.z = millAngle(w.t);
    top.rotation.z = w.t * 0.48;
    const balls = fruit(w.t);
    oranges.forEach(({ a, shadow, spray }, j) => {
      for (const [i, d] of spray.entries()) {
        const b = balls[j];
        d.visible = !!b && Math.abs(b.s - C.mill) > 1.67;
        if (!d.visible) continue;
        const t = (w.t * 2.2 + i * 0.382) % 1;
        d.position.set(
          b.x + (i % 2 ? 1 : -1) * (0.44 + t * 0.92),
          hill(b.s) + 0.08 + Math.sin(Math.PI * t) * (0.22 + (i % 3) * 0.14),
          -b.s - t * 1.56
        );
        d.scale.setScalar((1 - t) * (0.097 + (i % 4) * 0.039));
      }
      const b = balls[j];
      a.visible = shadow.visible = !!b;
      if (b) {
        a.position.set(b.x, hill(b.s) + 1.29 + fruitLift(b.s), -b.s);
        a.rotation.x =
          (w.t * C.roll) / 1.305 + (b.x > road(b.s) ? 0.74 : -0.39);
        a.rotation.z = 0.29 * Math.sin(b.s * 0.17);
        shadow.visible = Math.abs(b.s - C.mill) > C.gap;
        shadow.position.set(b.x, hill(b.s) + 0.035, -b.s);
      }
    });
    const on = fan(w.t);
    flag.rotation.x = on || w.t % C.fan > 4.2 ? 0.12 : -1.32;
    spins.rotation.y = w.t * (on ? 12 : 1.2);
    gusts.forEach((m, j) => {
      const d = (j / 6 + w.t * 1.5) % 1;
      m.visible = on;
      m.position.set(6 + d, hill(46) + d * 4, -45.5 - d * 3.66);
      m.scale.setScalar(1.13 - 0.53 * d);
    });
  };
}
const finish = ['#ff3945', '#ff8a12', '#ffca39', '#74d4ff'].map(
  (color) =>
    new T.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.57 })
);
export function bloom(g: G) {
  const fixed = group(g),
    rand = rng();
  for (let i = 0; i < 106; i++) {
    const r = 10 + rand() * 32,
      a = i * 2.4;
    cloud(
      fixed,
      Math.cos(a) * r,
      -4.63 - rand() * 8,
      Math.sin(a) * r,
      1.8 + rand() * 2.5,
      ['#ffc2c2', '#eaa3d0', '#ffdfce'][i % 3],
      r > 18
    );
  }
  ball(fixed, '!#fffaac', -12, 2, -24, 2.18, 2.18, 2.18, 48);
  halo(g, -12, 2, -24, 3.1);
  for (let i = 0; i < 54; i++) {
    const a = i * 2.4;
    cloud(
      fixed,
      Math.cos(a) * 42,
      -2.5 + rand() * 5,
      Math.sin(a) * 42,
      2.1 + rand() * 2.9,
      '#ffc2c2',
      true
    );
    if (i % 7 === 0)
      for (let j = 0; j < 5; j++) {
        const h = rand() * 4.4 + 6;
        cyl(
          fixed,
          j % 2 ? '#cd8fae' : '#be80a6',
          Math.sin(a) * 53 + j * 1.33,
          -8 + h / 2,
          Math.cos(a) * 53 + Math.cos(j),
          2,
          h,
          0.32,
          9
        );
      }
  }
  for (let j = 0; j < 68; j++)
    ball(
      fixed,
      '!#ffeeb4',
      rand() * 32 - 16,
      rand() * 8 - 5,
      rand() * 29 - 17,
      0.038
    );
  cyl(fixed, '#ee8f1b', 0, -0.47, 0, 2.3, 0.84, 2.21, 48);
  cyl(fixed, '#ffbf21', 0, -0.11, 0, 2.19, 0.27, 2.18, 48);
  ring(fixed, '#ffdc37', 0, -0.042, 0, 2.12, 0.103);
  cyl(fixed, '#f6931e', 0, 0.26, 0, 0.83, 0.64, 0.82);
  cyl(fixed, '#57ac1a', 0, 0.99, 0, 0.127, 0.92);
  ball(fixed, gold, 0, 1.52, 0, 0.33, 0.41, 0.33);
  for (let j = 0; j < 8; j++) {
    blade(fixed, 0, 1.21, 0, 0.51, (tau * j) / 8, 0.83, (j % 3) + 1);
    ring(fixed, '#ffe561', 0, 0.043 + j * 0.07, 0, 0.84 - j * 0.01, 0.019);
  }
  ring(fixed, '#ee8526', 0, 0.027, 0, 1.98, 0.045);
  const shape = new T.Shape();
  shape.moveTo(-0.43, 0);
  shape.lineTo(0.43, 0);
  shape.lineTo(2.2, 6.36);
  shape.bezierCurveTo(2.41, 7.92, -2.41, 7.92, -2.2, 6.36);
  shape.closePath();
  const geo = geom('petal', () => {
    const geometry = new T.ExtrudeGeometry(shape, {
      depth: 0.46,
      bevelSegments: 6,
      bevelThickness: 0.097,
      bevelSize: 0.081
    });
    const v = geometry.attributes.position,
      colors = [];
    for (let i = 0; i < v.count; i++) {
      const y = v.getY(i),
        z = v.getZ(i);
      const warmth = 0.51 + 0.49 * clamp(y / 6, 0, 1);
      const relief = 0.63 + 0.37 * clamp((z - 0.27) * 3.5, 0, 1);
      colors.push(relief, warmth * relief, 0.7 * warmth * relief);
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    return geometry;
  });
  const petals = Array.from({ length: 12 }, (_, i) => {
    const a = group(g);
    a.rotation.y = (-i * tau) / 12;
    const hinge = group(a, 0, 0, -2.13);
    const m = mesh(hinge, geo, finish[2], 0, -0.557, 0);
    m.rotation.x = -Math.PI / 2;
    const trim = group(hinge);
    box(trim, '#d97821', 0, 0, -0.114, 0.5, 0.18, 0.48);
    cyl(trim, '#ffbd45', 0, 0.106, -0.108, 0.139, 0.088);
    ball(trim, '#ef9927', 0, 0.008, -3.68, 0.026, 0.012, 2.49);
    for (const k of [-1, 1]) {
      cyl(trim, '#ff9634', k * 0.26, 0.065, -0.116, 0.086, 0.29).rotation.z =
        Math.PI / 2;
      ball(trim, '#fff176', k * 0.41, 0.063, -0.116, 0.048, 0.064, 0.064);
      for (let j = 0; j < 4; j++)
        ball(
          trim,
          '#ffdb67',
          k * (0.84 + j * 0.24),
          0.013,
          -2 - j * 1.13,
          0.055,
          0.01,
          0.123
        );
    }
    batch(trim, false);
    const cross = group(hinge, 0, 0.039, -5.4),
      lines = group(hinge, 0, 0.038, -5.4);
    for (const k of [-1, 1]) {
      box(cross, '!#fff9e9', 0, 0, 0, 2.91, 0.042, 0.51).rotation.y =
        (k * Math.PI) / 4;
      box(lines, '!#fff9e9', 0, 0, k * 0.39, 2.63, 0.042, 0.41);
    }
    const base = group(fixed);
    base.rotation.y = a.rotation.y;
    ball(base, '#d37616', 0, 0.056, -1.54, 0.21, 0.065, 0.39);
    return { m, hinge, cross, lines };
  });
  batch(fixed, false);
  const bar = group(g);
  for (let i = 0; i < 12; i++)
    cyl(
      bar,
      i % 2 ? aqua : milk,
      0,
      0.42,
      -1 - i * 0.76,
      0.294,
      0.776
    ).rotation.x = Math.PI / 2;
  ball(bar, aqua, 0, 0.42, -9.69, 0.296);
  batch(bar);
  const second = group(g);
  for (let i = 0; i < 12; i++)
    cyl(
      second,
      i % 2 ? '#fd5b50' : milk,
      0,
      0.42,
      1 + i * 0.76,
      0.294,
      0.776
    ).rotation.x = Math.PI / 2;
  ball(second, '#fd5b50', 0, 0.42, 9.69, 0.296);
  batch(second);
  const forecast = group(g);
  for (let i = 0; i < 8; i++)
    box(
      forecast,
      '!#ffe5df',
      0,
      0.11,
      1.52 + i * 1.08,
      0.42,
      0.055,
      0.66,
      0.025
    );
  batch(forecast, false);
  const stand = group(g);
  cyl(stand, '#ffac13', 0, -0.34, 0, 1.94, 0.63, 2, 52);
  ring(stand, '#fff283', 0, -0.069, 0, 1.928, 0.085);
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14;
    flower(
      stand,
      1.78 * Math.sin(a),
      0.018,
      1.78 * Math.cos(a),
      0.09,
      i % 2 ? '#fffade' : '#ff8d30'
    ).rotation.x = -1.25;
  }
  batch(stand, false);
  const surge = group(g);
  const front = ring(surge, '!#fffdf9', 0, 0.39, 0, 1, 0.041);
  const edge = ring(surge, '!#19f5ff', 0, 0.27, 0, 1, 0.071);
  const core = ring(surge, '!#9d47ff', 0, 0.13, 0, 0.97, 0.072);
  const duelMaterial = finish[3];
  const breeze = Array.from({ length: 16 }, (_, j) =>
    ball(g, j % 2 ? '#c9ed24' : '#70c024', 0, 0, 0, 0.35, 0.093, 0.17)
  );
  return (w: World) => {
    const marks = warning(w);
    const podium = w.phase === 'end';
    const r = pulse(w);
    surge.visible = w.duel && !podium && w.phase === 'run' && r < 10.5;
    const radius = Math.max(1.23, r);
    for (const m of [front, edge, core]) m.scale.set(radius, radius, 1.4);
    surge.position.y = r < 1.23 ? 0.22 * Math.sin(w.t * 16) : 0;
    bar.visible = !podium;
    fixed.position.y = podium ? -2.4 : 0;
    stand.visible = podium;
    bar.rotation.y = second.rotation.y = forecast.rotation.y = -w.bar;
    second.visible = !podium && secondSweep(w);
    forecast.visible = !podium && w.dropped.length === 2 && !second.visible;
    forecast.scale.x = 1 + 0.55 * Math.sin(w.t * 21);
    petals.forEach(({ m, hinge, cross, lines }, j) => {
      const fall = w.dropped.includes(j);
      cross.visible = marks[0] === j;
      lines.visible = marks[1] === j;
      cross.scale.setScalar(1 + Math.sin(w.t * 14) * 0.089);
      m.material =
        w.duel && !cross.visible && !lines.visible
          ? duelMaterial
          : finish[cross.visible ? 0 : lines.visible ? 1 : 2];
      const drop = fall
        ? j === w.dropped.at(-1)
          ? clamp((w.t - w.fallAt) * 2.4, 0, 1)
          : 1
        : 0;
      hinge.rotation.x = -w.tip - drop * 1.46;
      hinge.position.y = -drop * drop * 8;
      hinge.visible = !podium && drop < 1;
    });
    breeze.forEach((m, i) => {
      m.visible = w.gust > 0 || podium;
      if (podium) {
        const t = performance.now() * 0.001;
        m.position.set(
          Math.sin(i * 9) * 2.6,
          ((i * 3.7 + t * 1.7) % 4) - 0.45,
          -0.7 - Math.abs(Math.sin(i))
        );
        m.rotation.z = t * 2 + i;
        m.scale.set(0.115, 0.039, 0.046);
        return;
      }
      m.position.set(
        (((w.t * 8 + i * 7) % 24) - 12) * w.dir,
        1.65 + Math.sin(w.t * 4 + i),
        Math.sin(i * 7) * 8
      );
      m.rotation.z = 0.4 * Math.sin(w.t * 8 + i);
    });
  };
}

const appleSkin = new T.MeshStandardMaterial({
  vertexColors: true,
  color: '#ff2746',
  roughness: 0.26
});
function applePass(fixed: G, g: G, camera?: T.Camera) {
  const iron = '#384973',
    plum = '#98334a',
    oak = mineral('#af6336', 'wood');
  const rand = rng(405);
  const canyon = group(g);
  for (let i = 0; i < 24; i++) {
    const s = 106 + i * 5;
    const x = (i % 2 ? -1 : 1) * (22 + rand() * 9);
    const y = hill(s) + (i % 2 ? -7 : 3);
    for (let j = 0; j < 4; j++) {
      const h = 8 + rand() * 9,
        u = x + j * 1.98;
      cyl(
        canyon,
        j % 2 ? '#cc6767' : '#e18b68',
        u,
        y + h * 0.5 - 9,
        -s,
        4.1,
        h,
        2.6,
        11
      );
      cyl(canyon, '#eeab6d', u, y + h - 9, -s, 2.74, 0.59, 2.71, 11);
      ball(
        canyon,
        j % 2 ? '#fe9533' : '#ff6545',
        u,
        y + h - 8.37,
        -s,
        2.24,
        1.05,
        2.17
      );
    }
    if (i % 3 === 0) cloud(canyon, x, 22 + rand() * 7, -s - 12, 2.2, '#ffddbc');
    if (i % 2 === 0)
      for (const k of [-1, 1]) {
        const u = road(s) + k * 10.3,
          v = hill(s) + (k === 1 ? 1.4 : -1);
        tree(canyon, u, v - 0.24, -s, 1.43 + rand() * 0.37, true, true);
        tuft(canyon, u - k * 1.38, v - 0.04, -s, 0.94, i);
        for (let j = 0; j < 4; j++)
          flower(
            canyon,
            u - k * 1.43,
            v + 0.24,
            -s + j * 0.58,
            0.14,
            j % 2 ? milk : gold
          );
      }
  }
  for (let j = 0; j < 12; j++)
    cloud(
      canyon,
      34 * Math.sin(j),
      25 + rand() * 8,
      -221 + 9 * Math.cos(j),
      3.1,
      '#ffeda4'
    );
  batch(canyon, false);
  for (const z of trenches) {
    for (const k of [-1, 1]) {
      const s = z + 2 * k,
        x = road(s);
      box(fixed, oak, x, hill(s) - 3.28, -s - k * 0.27, 14, 6.52, 0.54);
      for (let i = -9; i <= 9; i++)
        box(
          fixed,
          i % 2 ? milk : red,
          x + i * 0.72,
          hill(s) + 0.028,
          -s - k * 0.17,
          0.72,
          0.057,
          0.38,
          0.019,
          1
        );
      for (let j = 0; j < 4; j++)
        rod(
          fixed,
          '#c56b34',
          x - 5.4 + j * 3.6,
          hill(s) - 0.51,
          -s,
          x - 5.4 + j * 3.6,
          hill(s) - 9,
          -s,
          0.39
        );
    }
    for (const d of [3.4, 4.21]) {
      const s = z - d;
      for (const lane of [-4, 0, 4])
        for (const k of [-1, 1])
          box(
            fixed,
            milk,
            road(s) + lane + k * 0.52,
            hill(s) + 0.041,
            -s,
            1.28,
            0.065,
            0.31,
            0.03
          ).rotation.set(0.108, -k * 0.52, 0);
    }
  }
  const apple = geom('apple', () => {
    const geo = new T.SphereGeometry(1, 56, 40),
      v = geo.attributes.position,
      tint = [];
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        y = v.getY(i),
        z = v.getZ(i),
        r = x * x + z * z;
      const scale =
        1.48 * (1 + 0.145 * y + 0.022 * Math.sin(Math.atan2(x, z) * 5) * r);
      v.setXYZ(i, x * scale, 1.48 * y - 0.38 * y * Math.exp(-r * 8), z * scale);
      tint.push(1, 0.72 + 0.18 * y, 0.72 + 0.23 * y);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
    geo.computeVertexNormals();
    return geo;
  });
  const shell = appleSkin;
  const heads = swings.map((s, i) => {
    const frame = group(fixed, road(s), hill(s), -s);
    for (const k of [-1, 1]) {
      const x = k * 7.25;
      box(frame, oak, x, 3.45, 0, 0.67, 8.92, 0.68);
      rod(frame, oak, x, 4.52, 0, k * 4.42, 7.6, 0, 0.27);
      for (const h of [1, 4.5, 7.52]) {
        box(frame, iron, x, h, 0, 0.81, 0.4, 0.82);
        ball(frame, gold, x, h, 0.42, 0.107);
      }
    }
    box(frame, oak, 0, 7.53, 0, 15.75, 0.79, 0.81);
    box(frame, plum, 0, 8, 0, 16, 0.21, 1);
    cyl(frame, iron, 0, 7.53, 0, 0.63, 1.35).rotation.x = Math.PI / 2;
    ball(frame, gold, 0, 7.53, 0.7, 0.39, 0.39, 0.18);
    const pivot = group(g, road(s), hill(s) + 7.53, -s);
    for (let j = 0; j < 10; j++)
      cyl(pivot, j % 2 ? milk : plum, 0, -0.5 - j * 0.46, 0, 0.11, 0.47);
    cyl(pivot, oak, 0, -4.85, 0, 0.137, 0.87);
    mesh(pivot, apple, shell, 0, -6.25, 0);
    for (const k of [-1, 1]) blade(pivot, 0, -4.61, 0, 1.36, k * 1.48, 1.42, 1);
    batch(pivot);
    const shadow = blob(g, 0, 0, 0, 2.14, 1.64);
    shadow.rotation.x += 0.108;
    const track = group(frame);
    track.rotation.x = 0.108;
    for (let j = -8; j <= 8; j++)
      box(
        track,
        j % 2 ? plum : milk,
        j * 0.75,
        0.021,
        0,
        0.61,
        0.042,
        0.17,
        0.01,
        1
      );
    return (t: number) => {
      pivot.rotation.z = swingAngle(i, t);
      const pt = pendulum(i, t);
      // Cull foreground pendulums only once the follow camera has
      // passed the runner through the gate.
      const dz = (camera?.position.z ?? 20) + s;
      pivot.visible = !(
        camera &&
        dz >= -1.6 &&
        dz < 4.25 &&
        Math.abs(camera.position.x - pt.x) < 2.61
      );
      shadow.visible = pivot.visible;
      shadow.position.set(pt.x, hill(s) + 0.035, -s);
      shadow.material.opacity = 0.76 / (pt.y - hill(s));
    };
  });
  return (t: number) => heads.forEach((fn) => fn(t));
}
