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
  paint,
  geom,
  flower
} from './art.ts';
import { orange } from './orange.ts';
import { cloud, sea, rng, bunting, tree } from './island.ts';
import {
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
export function orchard(g: G, fine = true) {
  const fixed = group(g),
    rand = rng();
  const ocean = sea(g, -5, false, fine);
  for (let j = 0; j < 24; j++) {
    const x = Math.sin(j) * 56,
      s = 44 + 77 * Math.cos(j);
    cloud(fixed, x, 14 + 6 * Math.sin(j * 5), -s, 3, '#ffe7cc');
    if (j % 3 === 0) ball(fixed, '#dcac7b', x, -4, -s, 7, 6, 7);
  }
  ball(fixed, '!#fff9c6', -49, 9, -74, 6);
  const coords = [],
    idx = [],
    colors = [];
  // Continuous ribbon, with the same centerline as the collision surface.
  for (let i = 0; i <= 456; i++) {
    const s = -5 + i * 0.25,
      x = road(s),
      y = hill(s);
    for (const b of [-7, -6.63, -6.5, -2.32, -2.26, 2.26, 2.32, 6.5, 6.63, 7]) {
      coords.push(x + b, y, -s);
      colors.push(
        ...new T.Color(Math.abs(b) === 7 ? '#ffce8d' : '#ff985b').toArray()
      );
    }
    if (i > 0 && Math.abs(s - 0.125 - C.mill) > C.gap)
      for (let j = 0; j < 9; j++) {
        const a = (i - 1) * 10 + j;
        idx.push(a, a + 1, a + 10, a + 1, a + 11, a + 10);
      }
    if (i % 4 === 0 && Math.abs(s - C.mill) > C.gap) {
      for (const k of [-1, 1]) {
        if (k === 1 && s > 41 && s < 75) continue;
        const m = box(
          fixed,
          cream,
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
        if (i % 16 === 0) {
          ball(fixed, '#7bb925', x + k * 9.2, y - 0.21, -s, 2.18, 1.02, 2.01);
          if (i % 32 === 0) tree(fixed, x + k * 9.5, y + 0.25, -s, 1.54, true);
          for (let a = 0; a < 4; a++)
            flower(
              fixed,
              x + k * (7.78 + rand()),
              y + 0.73,
              -s + rand() * 2,
              0.145,
              '#ffda0b'
            ).rotation.x = -0.44;
        }
      }
      if (i % 12 === 0) {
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
        ball(fixed, '#78ab23', x + 18, y - 1, -s, 10, 6, 7);
        tree(fixed, x + 15.5, y + 3, -s, 1.91, true);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  mesh(
    fixed,
    geometry,
    new T.MeshStandardMaterial({ vertexColors: true }),
    0,
    0,
    0
  );
  for (const k of [-2.31, 2.31, -6.43, 6.43]) {
    for (let s = -5; s < 109; s += 0.5) {
      if (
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
  for (const s of [36, 102]) {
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
    bunting(line, 6.6, 0, 5);
  }
  cyl(fixed, cream, road(106), hill(106) + 2.5, -107, 2.68, 5.65, 1.54);
  cyl(fixed, red, road(106), hill(106) + 6.5, -107, 2.1, 2.72, 0.07);
  const top = windmill(g, road(106), hill(106) + 4.2, -104, 0.68);
  crossing(fixed);
  const hub = windmill(g, 0, hill(C.mill) + C.spindle, -C.mill, 1);
  const oranges = Array.from({ length: 8 }, () => {
    const a = orange(g),
      shadow = blob(g, 0, 0, 0, 1.6, 1.44);
    shadow.rotation.x += 0.108;
    return { a, shadow };
  });
  for (let s = 51; s < 74; s++) {
    const y = hill(s) + ramp(s);
    const wall = box(fixed, '#ebba80', 9.66, y - 2.06, -s, 6, 4, 1.26, 0.113);
    wall.rotation.x = s >= 63 ? -0.184 : 0.108;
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
    hub.rotation.z = millAngle(w.t);
    top.rotation.z = w.t * 0.48;
    const balls = fruit(w.t);
    oranges.forEach(({ a, shadow }, j) => {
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
      ['#ffc2c2', '#eaa3d0', '#ffdfce'][i % 3]
    );
  }
  ball(fixed, '!#fff7aa', -12, 2, -24, 2.18);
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
  const shape = new T.Shape();
  shape.moveTo(-0.43, 0);
  shape.lineTo(0.43, 0);
  shape.lineTo(2.2, 6.36);
  shape.bezierCurveTo(2.41, 7.92, -2.41, 7.92, -2.2, 6.36);
  shape.closePath();
  const geo = geom(
    'petal',
    () =>
      new T.ExtrudeGeometry(shape, {
        depth: 0.46,
        bevelSegments: 4,
        bevelThickness: 0.097,
        bevelSize: 0.081
      })
  );
  const petals = Array.from({ length: 12 }, (_, i) => {
    const a = group(g);
    a.rotation.y = (-i * tau) / 12;
    const hinge = group(a, 0, 0, -2.13);
    const m = mesh(hinge, geo, gold, 0, -0.557, 0);
    m.rotation.x = -Math.PI / 2;
    box(hinge, '#d97821', 0, 0, -0.114, 0.5, 0.18, 0.48);
    cyl(hinge, '#ffbd45', 0, 0.106, -0.108, 0.139, 0.088);
    ball(hinge, '#ef9224', 0, 0.008, -2.22, 0.047, 0.014, 1.34);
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
  const breeze = Array.from({ length: 16 }, (_, j) =>
    ball(g, j % 2 ? '#c9ed24' : '#70c024', 0, 0, 0, 0.35, 0.093, 0.17)
  );
  return (w: World) => {
    const marks = warning(w);
    const podium = w.phase === 'end';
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
      m.material = paint(
        cross.visible ? '#ff3945' : lines.visible ? '#ff8a12' : '#ffc330'
      );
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
