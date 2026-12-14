import {
  T,
  group,
  mesh,
  geom,
  ball,
  cyl,
  box,
  ring,
  rod,
  batch,
  paint
} from './art.ts';
import { bunting, cloud } from './island.ts';
import { randomStream } from './scenery.ts';
import { type World, tau } from './sim.ts';
import {
  belts,
  beltSpeed,
  presses,
  piston,
  gaps,
  stations,
  snowRows,
  snowX,
  gates,
  gateX,
  iceGap,
  shuttles,
  shuttleX,
  shuttleWidth,
  laserY,
  grid,
  sinkTime,
  surge,
  tileSide
} from './courses.ts';

type G = T.Object3D;
const ivory = '#fff6dd',
  cyan = '!#5efaff',
  pink = '!#ff377d',
  gold = '#ffb123',
  dark = '#24365f',
  white = '!#ffffff';
function bar(
  g: G,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number
) {
  const m = mesh(
    g,
    geom('plain', () => new T.BoxGeometry()),
    c,
    x,
    y,
    z
  );
  m.scale.set(w, h, d);
  return m;
}
function finish(g: G) {
  for (const s of stations) {
    if (s === 0) continue;
    const last = s === 152;
    bunting(g, 7.45, s, 5.5);
    for (const k of [-1, 1]) {
      const a = group(g, k * 7.43, 0, -s);
      for (let i = 0; i < 6; i++)
        cyl(a, i % 2 ? ivory : gold, 0, i * 0.86 + 0.43, 0, 0.14, 0.86);
      ball(a, gold, 0, 5.5, 0, 0.33);
      box(
        a,
        last ? '#ff4b5b' : '#ffbd00',
        -k * 0.89,
        4.67,
        0,
        1.78,
        0.95,
        0.12,
        0.05
      );
      for (let i = 0; i < 3; i++)
        ball(a, white, -k * (0.5 + i * 0.37), 4.7, 0.08, 0.12, 0.12, 0.03);
    }
    if (last) {
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 24; i++)
          bar(
            g,
            (i + j) % 2 ? dark : white,
            (i - 11.5) * 0.62,
            0.016,
            -s + j * 0.62 - 0.31,
            0.62,
            0.03,
            0.62
          );
    } else bar(g, '!#ffdb44', 0, 0.016, -s, 14.9, 0.03, 0.24);
  }
}
function pastry(
  g: G,
  x: number,
  y: number,
  z: number,
  r: number,
  color: string
) {
  const a = group(g, x, y, z);
  cyl(a, '#d77955', 0, 0, 0, r, 3.9 * r, r * 0.96);
  cyl(a, '#ffdf9f', 0, r * 0.64, 0, r * 1.01, 0.57 * r);
  cyl(a, color, 0, r * 1.95, 0, r * 1.035, 0.5 * r);
  ring(a, ivory, 0, r * 2.2, 0, 0.87 * r, 0.17 * r);
  for (let i = 0; i < 16; i++) {
    const b = group(a);
    b.rotation.y = (i * tau) / 16;
    ball(
      b,
      color,
      0,
      1.74 * r,
      r,
      0.2 * r,
      ((i % 3) + 1) * r * 0.18,
      0.1 * r,
      10
    );
    bar(
      b,
      i % 2 ? gold : '#fc8ac4',
      0,
      2.23 * r,
      0.61 * r,
      0.1 * r,
      0.09 * r,
      0.27 * r
    ).rotation.y = i;
  }
  ball(a, '#f23257', 0, 2.49 * r, 0, 0.44 * r);
  rod(a, '#79275c', 0, 2.81 * r, 0, 0.34 * r, 3.31 * r, 0, 0.05 * r);
  ball(
    a,
    '#63cd48',
    0.32 * r,
    3.07 * r,
    0,
    0.41 * r,
    0.1 * r,
    0.18 * r
  ).rotation.z = 0.4;
}
// Hide a gate only while it sits between the follow camera and the runner.
function blocksView(z: number, runner: number, camera: number) {
  return (
    (runner > z + 0.58 && camera < z + 0.66) ||
    (runner < z - 0.58 && camera > z - 0.66)
  );
}
function sweets(g: G) {
  const fixed = group(g),
    rand = randomStream(271);
  finish(fixed);
  for (let i = 0; i < 34; i++) {
    const k = i % 2 ? 1 : -1,
      s = i * 5.5 - 6;
    pastry(
      fixed,
      (11 + rand() * 12) * k,
      rand() * 9 - 13,
      -s,
      1.6 + rand() * 2.2,
      ['#ff8eb4', '#7be4df', '#ffe9b1', '#915650'][i % 4]
    );
    cloud(
      fixed,
      k * (24 + rand() * 22),
      rand() * 17 - 7,
      -s,
      4,
      '#ffe4ef',
      true
    );
    const a = group(fixed, k * (9.7 + rand() * 2), -6, -s);
    a.rotation.z = k * (rand() - 0.5) * 0.58;
    const h = 5 + rand() * 7;
    cyl(a, ivory, 0, h / 2, 0, 0.115, h);
    const l = group(a, 0, h, 0);
    l.rotation.x = 1.43;
    const c = i % 3 ? '#fb5286' : '#50d3cb';
    cyl(l, c, 0, 0, 0, 1.24, 0.49, 1.24, 32);
    ring(l, ivory, 0, 0, 0, 1.18, 0.19);
    for (let j = 0; j < 3; j++)
      ring(l, ivory, 0, 0.22, 0, 0.22 + j * 0.33, 0.084);
  }
  for (let j = 0; j < 5; j++) {
    const lo = j ? gaps[j - 1][1] : -6,
      hi = j < 4 ? gaps[j][0] : 159,
      z = -(hi + lo) * 0.5;
    box(fixed, '#a45545', 0, -0.84, z, 15, 1.48, hi - lo, 0.25);
    box(fixed, '#ffb874', 0, -0.32, z, 15.05, 0.37, hi - lo, 0.1);
    box(fixed, '#fff0ba', 0, -0.13, z, 15.1, 0.26, hi - lo, 0.11);
    for (const k of [-1, 1])
      box(fixed, '#fb5083', 7.37 * k, -0.09, z, 0.36, 0.26, hi - lo, 0.11);
    for (let s = lo + 1; s < hi - 0.3; s += 1.42)
      for (const k of [-1, 1])
        bar(
          fixed,
          k === 1 ? '#ff8096' : '#efac44',
          k * (5 + rand() * 1.6),
          0.013,
          -s,
          0.52,
          0.025,
          0.125
        ).rotation.y = rand() * 3;
    for (const z of [lo, hi])
      bar(fixed, '#f65755', 0, 0.012, -z, 14.4, 0.02, 0.22);
  }
  const moves = belts.map((s, i) => {
    const c = i % 2 ? '#3bc5c1' : '#fd6c96';
    box(fixed, c, 0, -0.086, -s, 14.43, 0.22, 6.3);
    for (const k of [-1, 1])
      for (let j = -3; j <= 3; j++) {
        cyl(fixed, ivory, k * 7.24, 0.11, -s + j * 0.9, 0.18, 0.21, 0.18, 12);
      }
    const arrows = group(g, 0, 0.04, -s);
    for (let j = -3; j <= 3; j++) {
      for (const k of [-1, 1]) {
        const a = bar(arrows, white, j * 2, 0.016, k * 0.85, 0.34, 0.026, 2.06);
        a.rotation.y = k * (i % 2 ? -0.58 : 0.58);
      }
      bar(arrows, '#fff5d9', j * 2 - 1, 0.011, 0, 0.036, 0.016, 6.28);
    }
    batch(arrows, false);
    return (t: number) => {
      arrows.position.x = ((((t * beltSpeed(i)) % 2) + 2) % 2) - 1;
    };
  });
  const machines = presses.map((s, i) => {
    const frame = group(g);
    const a = group(fixed, 0, 0, -s);
    for (const k of [-1, 1]) {
      cyl(a, '#d44774', k * 7.66, 3.35, 0, 0.31, 6.7);
      for (let j = 0; j < 8; j++)
        cyl(a, ivory, k * 7.66, j * 0.8 + 0.2, 0, 0.32, 0.39);
      ball(a, gold, k * 7.66, 6.55, 0, 0.57);
    }
    box(a, '#e94473', 0, 6.25, 0, 15.8, 0.72, 1.2, 0.21);
    box(a, '#ffaf46', 0, 6.64, 0, 15.8, 0.28, 1.2, 0.1);
    for (let l = -1; l <= 1; l++) {
      const x = l * 5,
        c = ['#fa5883', '#a65be2', '#25bba5'][l + 1];
      box(a, '#f77960', x, 0.019, 0, 4.78, 0.035, 2.1);
      for (let j = -2; j <= 2; j++)
        bar(
          a,
          '#ffc069',
          x + j * 0.83,
          0.043,
          0,
          0.32,
          0.012,
          1.78
        ).rotation.y = 0.35;
      cyl(a, gold, x, 5.81, 0, 0.59, 0.47);
      const press = group(frame, x, 0, -s);
      box(press, c, 0, 0.64, 0, 4.72, 1.27, 1.9, 0.33);
      box(press, '#fff4db', 0, 0.3, 0, 4.77, 0.28, 1.95, 0.12);
      for (const k of [-1, 1])
        ball(press, dark, k * 0.57, 0.8, 0.95, 0.115, 0.195, 0.061);
      box(press, '#ff9da0', 0, 0.81, 0.959, 0.38, 0.17, 0.06);
      batch(press);
      const stem = cyl(frame, '#f4c783', x, 4, -s, 0.31, 1);
      moves.push((t) => {
        const y = piston(i, l, t);
        press.position.y = y;
        stem.scale.y = 5.9 - y - 1.1;
        stem.position.y = 5.9 - stem.scale.y * 0.5;
      });
    }
    return frame;
  });
  batch(fixed, false);
  return (w: World, runner: number, camera: number) => {
    for (const update of moves) update(w.t);
    machines.forEach(
      (frame, i) => (frame.visible = !blocksView(presses[i], runner, camera))
    );
  };
}
function alpine(g: G) {
  const fixed = group(g),
    rand = randomStream(47);
  finish(fixed);
  box(fixed, '#4386bf', 0, -1.1, -76.5, 15, 1.62, 165, 0.36);
  box(fixed, '#b2ecff', 0, -0.21, -76.5, 15.05, 0.42, 165, 0.19);
  for (let i = 0; i < 225; i++) {
    const s = rand() * 164 - 6,
      x = rand() * 14 - 7;
    bar(
      fixed,
      i % 3 ? '#d8fcff' : '#8bd3f2',
      x,
      0.006,
      -s,
      0.025 + rand() * 0.09,
      0.01,
      rand() * 2.6 + 0.45
    ).rotation.y = 0.53;
  }
  for (const s of stations)
    box(fixed, '#f5fbff', 0, -0.13, -s, 15.08, 0.31, 7.2, 0.14);
  for (let j = 0; j < 44; j++) {
    const k = j % 2 ? -1 : 1,
      z = -j * 4 + 4;
    const a = group(fixed, k * (11 + rand() * 3), -2, z);
    ball(a, '#ecfaff', k * 3, -0.6, 0, 6.7, 2.9, 6);
    const h = 3 + rand() * 5;
    cyl(a, '#805153', 0, 1.4, 0, 0.38, 3);
    for (let i = 0; i < 3; i++) {
      const b = h * (0.29 - i * 0.046);
      cyl(a, '#167e8a', 0, 1.85 + i * h * 0.24, 0, b, h * 0.56, 0.09, 12);
      cyl(
        a,
        '#ecfcff',
        0,
        2.22 + i * h * 0.24,
        0,
        b * 1.02,
        h * 0.56,
        0.06,
        12
      );
    }
    const x = k * (26 + rand() * 15),
      r = 7 + rand() * 13;
    cyl(fixed, '#78aed3', x, -3, z, r, r * 2, 0.2, 9);
    cyl(fixed, '#ffffff', x, r * 0.67 - 3, z, r * 0.37, r * 0.73, 0.16, 9);
    if (j % 3 === 0)
      cloud(fixed, k * 19, rand() * 6 + 5, z, 2.6, '#fffaff', true);
  }
  for (let i = 0; i < 41; i++)
    for (const k of [-1, 1]) {
      const a = group(fixed, k * 7.47, 0, -i * 4);
      cyl(a, i % 2 ? '#f4544a' : '#437fff', 0, 0.3, 0, 0.095, 0.6);
      ball(a, ivory, 0, 0.64, 0, 0.14);
    }
  const walls = gates.map((s, i) => {
    const a = group(g, 0, 0, -s),
      gap = iceGap(i),
      c = i % 2 ? '#2966ee' : '#ef3850';
    for (const k of [-1, 1]) {
      const b = group(a, gap * k, 0, 0);
      box(b, c, k * 5.6, 1.37, 0, 11.2, 2.78, 0.57, 0.19);
      for (const y of [0.37, 2.28])
        bar(b, ivory, k * 5.62, y, 0, 11, 0.21, 0.6);
      cyl(b, ivory, 0, 1.81, 0, 0.155, 3.62);
      ball(b, c, 0, 3.63, 0, 0.24);
      box(b, c, k * 0.73, 3.19, 0, 1.45, 0.65, 0.1);
      for (let j = 0; j < 3; j++)
        for (const sign of [-1, 1])
          bar(
            b,
            white,
            k * (1 + j * 1.13),
            1.33 + sign * 0.31,
            0.306,
            0.25,
            0.91,
            0.045
          ).rotation.z = -k * sign * 0.77;
    }
    bar(a, '!#39eff5', 0, 0.037, 0, gap * 2, 0.045, 0.39);
    batch(a);
    return a;
  });
  const rolls = snowRows.map((s, i) => {
    const a = group(g, 0, 0.97, -s);
    ball(a, '#f9fdff', 0, 0, 0, 1, 1, 1, 32);
    for (let j = 0; j < 23; j++) {
      const phi = j * 2.4,
        y = j / 12 - 1,
        r = Math.sqrt(1 - y * y);
      ball(
        a,
        j % 3 ? '#f6fcff' : '#d7f0ff',
        r * Math.cos(phi) * 0.93,
        y * 0.93,
        r * Math.sin(phi) * 0.93,
        0.17,
        0.15,
        0.18,
        9
      );
    }
    const k = i % 2 ? 1 : -1;
    box(fixed, '#285b98', k * 8.42, 0.34, -s, 1.55, 1.52, 2.82, 0.32);
    cyl(fixed, '#5a6e9b', k * 8.42, 1.08, -s, 1.32, 1.63).rotation.z =
      Math.PI / 2;
    ring(fixed, '#ffbd21', k * 7.59, 1.08, -s, 1.31, 0.135).rotation.y =
      Math.PI / 2;
    batch(a);
    return a;
  });
  batch(fixed, false);
  return (w: World, runner: number, camera: number) => {
    rolls.forEach((m, i) => {
      m.position.x = snowX(i, w.t);
      m.rotation.z = -m.position.x;
    });
    walls.forEach((m, i) => {
      m.position.x = gateX(i, w.t);
      m.visible = !blocksView(gates[i], runner, camera);
    });
  };
}

function cosmos(g: G, city: boolean) {
  const rand = randomStream(437);
  for (let i = 0; i < 450; i++) {
    const r = 0.034 + rand() ** 4 * 0.13;
    ball(
      g,
      i % 3 ? white : '!#ffe098',
      rand() * 144 - 72,
      rand() * 68 - 23,
      city ? rand() * 120 - 60 : rand() * 250 - 220,
      r,
      r,
      r,
      5
    );
  }
  for (let i = 0; i < (city ? 4 : 12); i++) {
    const a = group(
      g,
      (i % 2 ? 1 : -1) * (20 + rand() * 28),
      rand() * 20 - 4,
      city ? -37 + i * 23 : -i * 18 + 5
    );
    const r = 3 + rand() * 6;
    const c = ['#ff9465', '#894fc9', '#ff6891', '#4cb7ff'][i % 4];
    ball(a, c, 0, 0, 0, r, r, r, 36);
    a.rotation.z = ((i % 3) - 1) * 0.51 + 0.21;
    for (const sign of [-1, 1]) {
      ring(
        a,
        i % 2 ? '!#78ebff' : '!#ffdda7',
        0,
        0,
        0,
        r * (1.38 + sign * 0.09),
        r * (sign === 1 ? 0.027 : 0.091)
      );
      ring(
        a,
        i % 2 ? '#ae8afb' : '#ffbe65',
        0,
        r * sign * 0.38,
        0,
        r * 0.919,
        r * 0.04
      );
    }
  }
}
function orbit(g: G) {
  const fixed = group(g);
  cosmos(fixed, false);
  finish(fixed);
  const beam: T.Group[] = [];
  for (let i = 0; i < stations.length; i++) {
    const s = stations[i],
      d = i === 0 || i === 4 ? 12 : 9.2;
    box(fixed, dark, 0, -0.74, -s, 15.2, 1.37, d, 0.38);
    box(fixed, '#aeaffe', 0, -0.13, -s, 15.17, 0.26, d, 0.13);
    for (const k of [-1, 1]) {
      box(fixed, cyan, 0, -0.48, -s + k * d * 0.5, 14.4, 0.13, 0.09);
      bar(fixed, white, 7.19 * k, 0.016, -s, 0.2, 0.02, d - 0.38);
      cyl(fixed, dark, k * 5.1, -1.6, -s, 1.35, 1.84, 1.9);
      ring(fixed, cyan, k * 5.1, -2.5, -s, 1.28, 0.089);
      if (i > 0 && i < 4) {
        cyl(fixed, '#5a51ad', k * 7.19, 1.68, -s, 0.24, 3.36);
        ball(fixed, pink, k * 7.19, 3.36, -s, 0.28);
      }
      for (let j = 0; j < 2; j++)
        bar(
          fixed,
          '#6a55e9',
          k * 0.62,
          0.02,
          -s + 1.5 + j * 0.96,
          1.69,
          0.029,
          0.32
        ).rotation.y = k * -0.6;
    }
    if (i > 0 && i < 4) {
      const b = group(g, 0, 0, -s);
      cyl(b, pink, 0, 0, 0, 0.128, 14.24).rotation.z = 1.571;
      bar(b, '!#fff4b8', 0, 0, 0.125, 14.24, 0.077, 0.02);
      for (const k of [-1, 1]) ball(b, gold, k * 7.2, 0, 0, 0.42);
      beam.push(b);
    }
  }
  for (let j = 0; j < 15; j++) {
    const a = group(
      fixed,
      (j % 2 ? 1 : -1) * (10 + (j % 3) * 1.85),
      (j % 5) - 5,
      -j * 11
    );
    a.rotation.z = j % 2 ? 0.36 : -0.29;
    cyl(a, ivory, 0, 0, 0, 0.97, 3.25);
    cyl(a, '#ff5b44', 0, 2.47, 0, 0.99, 1.74, 0.08);
    cyl(a, dark, 0, -1.82, 0, 0.96, 0.52, 0.64);
    ball(a, cyan, 0, -2.6, 0, 0.68, 1.1, 0.69);
    ball(a, '#174f82', 0, 0.45, 0.95, 0.43, 0.43, 0.1);
    ring(a, gold, 0, 0.45, 0.97, 0.44, 0.07).rotation.x = 0;
    for (const k of [-1, 1])
      box(a, '#ff464f', k, -1.18, 0, 0.64, 1.67, 0.31, 0.14).rotation.z =
        k * 0.35;
  }
  const cars = shuttles.map(({ s, j }, i) => {
    const w = shuttleWidth(i);
    for (const k of [-1, 1]) {
      bar(fixed, dark, 0, -1.26, -s + k * 2, 19, 0.32, 0.45);
      bar(fixed, cyan, 0, -1.14, -s + k * 2, 19, 0.11, 0.48);
    }
    const a = group(g, 0, 0, -s);
    box(a, '#4e4097', 0, -0.54, 0, w * 2, 1.05, 6.2, 0.36);
    box(
      a,
      j === 1 ? '#ffb535' : '#63d8f2',
      0,
      -0.13,
      0,
      w * 2,
      0.26,
      6.16,
      0.12
    );
    box(a, '#f4efff', 0, -0.07, 0, w * 2 - 0.61, 0.15, 5.62, 0.07);
    for (const k of [-1, 1]) {
      box(a, cyan, k * w * 0.92, -0.53, 0, 0.73, 0.18, 5.5);
      box(a, '!#ffd638', 0, -0.52, k * 3.095, w * 1.65, 0.13, 0.05);
      for (let l = 0; l < 3; l++)
        bar(
          a,
          j === 1 ? '#ff8c31' : '#26b4e8',
          k * 0.52,
          0.025,
          1.14 - l * 1.13,
          1.45,
          0.03,
          0.39
        ).rotation.y = -k * 0.64;
    }
    batch(a);
    return a;
  });
  batch(fixed, false);
  return (w: World) => {
    cars.forEach((a, i) => (a.position.x = shuttleX(i, w.t)));
    beam.forEach((b, i) => (b.position.y = laserY(i + 1, w.t)));
  };
}

function disco(g: G) {
  const fixed = group(g),
    rand = randomStream(214);
  cosmos(fixed, true);
  for (let i = 0; i < 58; i++) {
    const a = group(fixed);
    a.rotation.y = (i * tau) / 58;
    const z = -23 - rand() * 17,
      h = rand() * 11 - 6;
    const c = [pink, cyan, '!#ffdf6c', '!#be80ff'][i % 4];
    bar(a, '#32346d', 0, h - 10, z, 3.4, 20, 3.5);
    bar(a, c, 0, h, z, 3.49, 0.16, 3.61);
    for (let row = 0; row < 11; row++)
      for (let j = -2; j <= 2; j++) {
        if (rand() < 0.55)
          bar(a, c, j * 0.5, h - 1 - row * 0.95, z + 1.77, 0.29, 0.42, 0.04);
      }
  }
  for (let i = 0; i < 4; i++) {
    const a = group(fixed);
    a.rotation.y = (i * tau) / 4;
    for (const k of [-1, 1]) {
      const b = group(a, k * 8.3, -1, -13);
      box(b, dark, 0, 0, 0, 2.67, 5.6, 1.5, 0.27);
      for (const y of [-1.25, 1.14]) {
        ball(b, '#0c1e49', 0, y, 0.72, 1.08, 1.08, 0.12);
        ring(b, cyan, 0, y, 0.77, 1.04, 0.077).rotation.x = 0;
        ball(b, '#ab6dfb', 0, y, 0.79, 0.54, 0.54, 0.21);
      }
    }
    box(a, dark, 0, -0.83, -10.35, 19.7, 0.61, 0.78);
    for (let j = -8; j <= 8; j++)
      bar(a, cyan, j, -0.46, -10.35, 0.74, 0.16, 0.5);
  }
  batch(fixed, false);
  const tiles = grid.map(({ x, s }, i) => {
    const a = group(g, x * tileSide, 0, -s * tileSide);
    const top = box(a, dark, 0, -0.16, 0, 2.61, 0.32, 2.61, 0.14);
    box(a, '#473691', 0, -0.56, 0, 2.57, 0.68, 2.57, 0.16);
    box(a, cyan, 0, -0.39, 0, 2.6, 0.09, 2.6);
    const cross = group(a, 0, 0.026);
    for (const k of [-1, 1])
      bar(cross, white, 0, 0, 0, 1.65, 0.036, 0.24).rotation.y = k * 0.785;
    if (i === 24) ring(a, '!#fffddb', 0, 0.018, 0, 0.77, 0.045);
    return {
      a,
      top,
      cross,
      base: paint(i === 24 ? '#ffbf3a' : (x + s) % 2 ? '#43a5ee' : '#816dea')
    };
  });
  const wave = group(g);
  for (let j = -1; j <= 1; j++) {
    const y = 0.36 - Math.abs(j) * 0.14;
    bar(wave, j ? '!#ff58a2' : white, 0, y, j * 0.24, 18.65, 0.11, 0.105);
  }
  for (const k of [-1, 1]) {
    ball(wave, pink, k * 9.42, 0.34, 0, 0.55);
    ring(wave, white, k * 9.42, 0.34, 0, 0.63, 0.056).rotation.z = 1.571;
  }
  const podium = group(g);
  cyl(podium, '#4838a4', 0, -0.59, 0, 2.65, 1.15);
  ring(podium, gold, 0, -0.04, 0, 2.55, 0.11);
  return (w: World) => {
    const end = w.phase === 'end';
    podium.visible = end;
    const { axis, pos } = surge(w);
    wave.visible = !end && w.phase === 'run';
    wave.rotation.y = axis === 'x' ? 1.571 : 0;
    wave.position.set(axis === 'x' ? pos : 0, 0, axis === 's' ? -pos : 0);
    tiles.forEach(({ a, top, cross, base }, i) => {
      const left = sinkTime(i, w) - w.t;
      a.visible = !end && left > -0.58;
      top.material =
        left < 0.55 ? paint('#ff235f') : left < 1.65 ? paint('#ff9a18') : base;
      cross.visible = left < 1.65;
      cross.scale.setScalar(0.93 + 0.15 * Math.sin(w.t * 13));
      a.position.y = left > 0 ? 0 : -left * left * 28;
    });
  };
}
export function newCourse(g: G, id: number) {
  return id === 5
    ? sweets(g)
    : id === 6
      ? alpine(g)
      : id === 7
        ? orbit(g)
        : disco(g);
}
