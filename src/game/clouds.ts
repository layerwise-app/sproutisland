import { mineral } from './scenery.ts';
import {
  T,
  ball,
  batch,
  box,
  cyl,
  group,
  mesh,
  geom,
  ring,
  rod
} from './art.ts';
import { cloud, rng, bunting } from './island.ts';
import {
  tau,
  cloudPath,
  deck,
  drumX,
  drumY,
  crosswind,
  drumRadius,
  launchDrum,
  type World
} from './sim.ts';

const milk = '#fffbe3',
  plum = '#6038be',
  orange = '#ff6138',
  mint = '#0ad6c2',
  gold = '#ffb725';
function balloon(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  color: string
) {
  const b = group(g, x, y, z);
  b.scale.setScalar(r);
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12;
    const lobe = mesh(
      b,
      geom('balloon-gore', () => {
        const geom = new T.SphereGeometry(1, 16, 26),
          v = geom.attributes.position;
        for (let k = 0; k < v.count; k++) {
          const y = v.getY(k);
          v.setXYZ(
            k,
            v.getX(k) * (0.77 + 0.27 * y),
            y * 1.92,
            v.getZ(k) * (0.44 + 0.16 * y)
          );
        }
        geom.computeVertexNormals();
        return geom;
      }),
      j % 2 ? milk : color,
      0,
      0,
      0
    );
    lobe.rotation.y = -a;
    lobe.position.set(0.72 * Math.cos(a), 0, 0.72 * Math.sin(a));
  }
  cyl(b, color, 0, -1.76, 0, 0.42, 0.78, 0.96, 32);
  ring(b, gold, 0, -2.14, 0, 0.4, 0.068);
  for (const k of [-1, 1])
    for (const d of [-1, 1])
      rod(
        b,
        '#b66a55',
        0.27 * k,
        -2.1,
        0.27 * d,
        0.37 * k,
        -2.89,
        0.37 * d,
        0.026
      );
  ring(b, gold, 0, 1.68, 0, 0.72, 0.054);
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12;
    ball(b, gold, 1.41 * Math.cos(a), -0.3, 1.41 * Math.sin(a), 0.075);
    for (let i = 0; i < 5; i++) {
      const t = a + (tau * i) / 60;
      ball(
        b,
        milk,
        1.38 * Math.cos(t),
        -0.34 - 0.22 * Math.sin((i * Math.PI) / 5),
        1.38 * Math.sin(t),
        0.077,
        0.067,
        0.079,
        10
      );
    }
  }
  for (let i = 0; i < 5; i++)
    box(
      b,
      i % 2 ? '#c16e36' : '#f0a236',
      0,
      -2.99 - i * 0.113,
      0,
      0.914,
      0.106,
      0.914,
      0.05
    );
  ball(b, '!#ffed83', 0, -2.65, 0, 0.112, 0.28, 0.112);
  box(b, '#d87945', 0, -3.14, 0, 0.86, 0.65, 0.86, 0.11);
  box(b, gold, 0, -2.86, 0, 0.94, 0.14, 0.94, 0.06);
  return b;
}
function chevron(g: T.Object3D, x: number, z: number, color: string) {
  for (const k of [-1, 1])
    box(g, color, x + k * 0.34, 0.024, z, 0.9, 0.044, 0.24, 0.019).rotation.y =
      -k * 0.58;
}
export function cloudCourse(g: T.Object3D) {
  const env = group(g),
    rand = rng(137);
  for (let i = 0; i < 166; i++) {
    const h = i % 3 === 0;
    cloud(
      env,
      (i % 2 ? 1 : -1) * (h ? 22 + rand() * 24 : rand() * 23),
      h ? rand() * 9 - 6 : -8 - rand() * 6,
      9 - rand() * 187,
      1.9 + rand() * 2.45,
      ['#c5caff', '#edfaff', '#ffe2fb'][i % 3]
    );
  }
  for (let j = 0; j < 18; j++)
    balloon(
      env,
      (j % 2 ? 1 : -1) * (10 + rand() * 9),
      rand() * 7 - 0.25,
      -4 - j * 8.5,
      1 + rand() * 0.76,
      [orange, plum, mint, gold][j % 4]
    );
  for (const i of [0, 4, 9, 14, 18]) {
    const b = group(env, 0, drumY(i, 0), -cloudPath[i]);
    const d = i === 4 ? 8 : 10;
    box(b, plum, 0, -0.82, 0, 13.7, 1.56, d, 0.68);
    box(b, '#1ad2ee', 0, -0.4, 0, 13.72, 0.68, d, 0.29);
    box(
      b,
      i !== 0 && i !== 18 ? '#ffca31' : '#83f5ec',
      0,
      -0.155,
      0,
      13.55,
      0.31,
      d - 0.11,
      0.14
    );
    for (const k of [-1, 1]) {
      box(b, milk, k * 6.31, 0.014, 0, 0.16, 0.027, d - 0.51, 0.01);
      for (let j = 0; j < 5; j++)
        ball(b, milk, k * 6, -1.32, j * 1.8 - 3.6, 1.45, 0.98, 1.4);
    }
    if (i !== 18)
      for (let j = -2; j <= 2; j++) chevron(b, j * 2.28, 1 - d / 2, milk);
    if (i && i !== 18) bunting(b, 6, 0, 7.25);
    if (i === 18) {
      bunting(b, 6, 2, 5.6);
      for (let j = 0; j < 20; j++)
        for (let k = 0; k < 2; k++)
          box(
            b,
            (j + k) % 2 ? plum : milk,
            -5.7 + j * 0.6,
            0.014,
            -1.7 - k * 0.6,
            0.6,
            0.03,
            0.6,
            0.005
          );
    }
  }
  const winds = [81, 90, 100, 119, 127, 135].map((s) => {
    const side = Math.sign(crosswind(s));
    const fixture = group(env, -side * 7.8, s > 108 ? 3 : 1, -s);
    cyl(fixture, plum, 0, -1, 0, 0.105, 8);
    for (let i = 0; i < 4; i++)
      cyl(
        fixture,
        i % 2 ? mint : gold,
        0,
        -4.74 + i * 0.27,
        0,
        0.84 - i * 0.12,
        0.26,
        0.76 - i * 0.12
      );
    ball(fixture, milk, 0, 3, 0, 0.23);
    const sock = group(g, -side * 7.8, s > 108 ? 6 : 4, -s);
    for (let j = 0; j < 7; j++)
      cyl(
        sock,
        j % 2 ? milk : orange,
        side * (j * 0.37 + 0.67),
        0,
        0,
        0.56 - 0.051 * j,
        0.38,
        0.508 - 0.051 * j
      ).rotation.z = (-side * Math.PI) / 2;
    for (const n of [-1, 1])
      rod(sock, milk, 0, 0, 0, side * 0.54, n * 0.49, 0, 0.035);
    batch(sock);
    const air = group(g);
    for (let j = 0; j < 9; j++)
      ball(
        air,
        '!#ffffeb',
        rand() * 5,
        rand() * 1.3,
        rand() * 4,
        0.42 + rand() * 0.49,
        0.028,
        0.033,
        8
      );
    batch(air, false);
    return (t: number) => {
      sock.rotation.z = side * (0.12 * Math.sin(t * 6 + s) - 0.12);
      air.position.set(
        side * (((t * 7.8 + s) % 18) - 9) - 2,
        s > 108 ? 3.38 : 1.38,
        -s
      );
    };
  });
  // The far arch marks the landing after the final glide.
  const arch = group(env, 0, 3.6, -146);
  for (let i = 0; i < 5; i++) {
    const arc = mesh(
      arch,
      geom(
        'rainbow' + i,
        () => new T.TorusGeometry(8 + i * 0.65, 0.34, 12, 76, Math.PI)
      ),
      [mint, '#399eff', plum, '#ff518f', gold][i],
      0,
      0,
      0
    );
    arc.castShadow = false;
  }
  for (const k of [-1, 1]) cloud(arch, k * 9, -0.48, 0, 1.75);
  batch(env, false);
  const drums = cloudPath.map((s, i) => {
    if (deck(i)) return null;
    const g1 = group(g, 0, 0, -s);
    const jump = launchDrum(i),
      r = drumRadius(i);
    const base = jump ? orange : plum,
      trim = jump ? gold : i >= 10 ? '#ed69c1' : mint;
    cyl(g1, base, 0, -0.66, 0, r - 0.08, 1.14, r - 0.08, 48);
    for (const y of [-1.14, -0.19]) ring(g1, trim, 0, y, 0, r - 0.14, 0.155);
    for (let j = 0; j < 20; j++) {
      const a = (j * tau) / 20,
        b = ((j + 1) * tau) / 20;
      const x = (r - 0.063) * Math.sin(a),
        z = (r - 0.063) * Math.cos(a);
      rod(
        g1,
        milk,
        x,
        j % 2 ? -1.08 : -0.22,
        z,
        (r - 0.063) * Math.sin(b),
        j % 2 ? -0.22 : -1.08,
        (r - 0.063) * Math.cos(b),
        0.043
      );
      ball(g1, gold, x, j % 2 ? -1.08 : -0.22, z, 0.103);
    }
    cyl(
      g1,
      mineral(jump ? '#ffde4f' : '#78f2ef', 'cloth'),
      0,
      -0.086,
      0,
      r - 0.16,
      0.172,
      r - 0.16,
      56
    );
    ring(g1, milk, 0, 0.01, 0, r - 0.38, 0.047);
    for (let j = 0; j < 36; j++) {
      const a = (j * tau) / 36;
      box(
        g1,
        milk,
        Math.sin(a) * (r - 0.55),
        0.008,
        Math.cos(a) * (r - 0.55),
        0.139,
        0.024,
        0.042,
        0.01,
        1
      ).rotation.y = a;
    }
    if (jump) {
      for (const z of [-0.45, 0.35]) chevron(g1, 0, z, orange);
      ring(g1, orange, 0, 0.01, 0, r - 0.62, 0.042);
    } else {
      for (const k of [-1, 1])
        for (const d of [-1, 1])
          box(
            g1,
            '!#fffde4',
            k * 1.16,
            0.017,
            d * 0.2,
            0.18,
            0.032,
            0.55,
            0.014
          ).rotation.y = k * d * 0.65;
    }
    for (let j = 0; j < 7; j++)
      ball(
        g1,
        '#ffefff',
        Math.sin((j * tau) / 7) * 1.33,
        -1.43,
        Math.cos((j * tau) / 7) * 1.33,
        1.04,
        0.61,
        1.04
      );
    batch(g1);
    return g1;
  });
  return (w: World) => {
    winds.forEach((f) => f(w.t));
    drums.forEach((g, i) => {
      if (!g) return;
      g.position.y = drumY(i, w.t);
      g.position.x = drumX(i, w.t);
      const land = Math.max(
        0,
        ...w.people.filter((p) => p.ground === i).map((p) => p.land)
      );
      g.scale.y = 1 - 0.13 * Math.sin((Math.PI * land) / 0.19);
    });
  };
}
