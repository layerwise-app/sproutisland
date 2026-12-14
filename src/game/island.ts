import { cloud, tide, wake } from './atmosphere.ts';
export { cloud };
import {
  groveTree as tree,
  villa as house,
  beacon,
  tuft,
  mineral,
  randomStream as rng
} from './scenery.ts';
export { tree, rng };
import {
  T,
  group,
  ball,
  box,
  cyl,
  rod,
  mesh,
  ring,
  batch,
  blob,
  flower,
  texture,
  geom
} from './art.ts';
import {
  tau,
  clamp,
  docks,
  ferries,
  boatX,
  swell,
  oarAngle,
  lilies,
  stones,
  padHeight,
  waveX,
  type World
} from './sim.ts';
type G = T.Object3D;
const white = '#fffaf1',
  blue = '#1573d8',
  gold = '#ffba10',
  red = '#ff4934',
  wood = '#c57237',
  leaf = '#65bb22';
export function sky(scene: T.Scene, round: number) {
  const stops =
    round === 8
      ? ['#0d1349', '#6825b7', '#f15cc4', '#271970']
      : round === 7
        ? ['#141044', '#282464', '#954ac2', '#241759']
        : round === 6
          ? ['#239deb', '#82efff', '#efffff', '#c9ebff']
          : round === 5
            ? ['#8563f4', '#ffb5d7', '#ffdebc', '#fc9ddc']
            : round === 4
              ? ['#fb8ba9', '#ffd392', '#e9a7d9', '#b180cc']
              : round === 3
                ? ['#7255e3', '#97d2ff', '#ffe1fd', '#a89cfa']
                : round === 2
                  ? ['#75abff', '#ffcdb8', '#ffe8bd', '#fd9689']
                  : ['#189bf9', '#79dfff', '#fffadc', '#c0faff'];
  scene.background = texture(8, 512, (c) => {
    const grad = c.createLinearGradient(0, 0, 0, 512);
    [0, 0.29, 0.51, 1].forEach((n, i) => grad.addColorStop(n, stops[i]));
    c.fillStyle = grad;
    c.fillRect(0, 0, 8, 512);
  });
  scene.fog = new T.FogExp2(
    round >= 7
      ? '#7347bd'
      : round === 5
        ? '#ffcdda'
        : round === 6
          ? '#edffff'
          : round === 4
            ? '#ffc5cf'
            : round === 3
              ? '#ead9ff'
              : round === 2
                ? '#ffe1ce'
                : '#b6efff',
    round === 0 ? 0.011 : 0.009
  );
}
export function sea(g: G, Y: number, home = false, fine = true) {
  const update = tide(g, Y, home, fine);
  const glints = group(g, 0, Y + 0.049),
    rand = rng();
  for (let i = 0; i < (home ? 300 : 800) * (fine ? 1 : 0.26); i++) {
    const x = (rand() - 0.5) * (home ? 29 : 70),
      z = home ? 4 - rand() * 20 : 6 - rand() * 70;
    ball(
      glints,
      i % 3 ? '!#9cf7ff' : '!#ffffff',
      x,
      0,
      z,
      (0.03 + rand() * 0.21) * (home ? 1 : 2),
      0.009,
      0.023,
      6
    );
  }
  batch(glints, false);
  return (t: number) => {
    update(t);
    glints.position.x = Math.sin(t) * 0.16;
    glints.scale.y = 1 + 0.6 * Math.sin(t * 3);
  };
}
export function lighthouse(g: G, x: number, y: number, z: number, r: number) {
  const a = group(g, x, y, z);
  a.scale.setScalar(r);
  for (let i = 0; i < 5; i++) {
    cyl(
      a,
      i % 2 ? red : white,
      0,
      i * 0.68 + 0.34,
      0,
      0.92 - i * 0.084,
      0.682,
      0.92 - (i + 1) * 0.084
    );
    if (i % 2 === 0)
      box(a, '#174574', 0, i * 0.68 + 0.34, 0.88 - i * 0.084, 0.19, 0.35, 0.12);
  }
  cyl(a, white, 0, 3.41, 0, 0.85, 0.19);
  cyl(a, '#296c96', 0, 3.55, 0, 0.63, 0.13);
  cyl(a, '#fff1a1', 0, 3.99, 0, 0.45, 0.78);
  for (let i = 0; i < 8; i++)
    cyl(
      a,
      '#254673',
      0.48 * Math.cos((i * tau) / 8),
      3.98,
      0.48 * Math.sin((i * tau) / 8),
      0.041,
      0.95
    );
  ball(a, red, 0, 4.41, 0, 0.68, 0.49, 0.68, 24);
  cyl(a, red, 0, 4.89, 0, 0.053, 0.55);
  ball(a, gold, 0, 5.2, 0, 0.11);
  beacon(a);
}
function coast(
  g: G,
  x: number,
  y: number,
  z: number,
  r: number,
  light = false
) {
  const a = group(g, x, y, z);
  a.scale.setScalar(r);
  wake(g, x, y, z, r * 4.95, r * 3.38);
  ball(a, '#ffda98', 0, -0.28, 0, 5.05, 1.09, 3.2, 22);
  ball(a, '#97d435', 0, 0.28, 0, 4.38, 0.68, 2.75);
  for (let i = 0; i < 15; i++) {
    const b = Math.cos(i * 4.3) * 4.39,
      d = Math.sin(i * 4.3) * 2.63;
    box(
      a,
      i % 3 ? '#f1d5af' : '#fff1d6',
      b,
      0.12,
      d,
      1.33,
      1.14,
      1.43,
      0.39
    ).rotation.set(0.2, i, 0.18);
    ball(a, leaf, b * 0.83, 0.54, d * 0.9, 0.716, 0.564, 0.72);
    for (let j = 0; j < 4; j++)
      tuft(
        a,
        b * 0.9 + 0.31 * Math.sin(j),
        0.766,
        d * 0.93 + 0.32 * Math.cos(j),
        0.63 + 0.15 * Math.cos(j * 6 + i),
        i + j
      );
  }
  if (light) {
    lighthouse(a, 0, 0.93, 0, 1);
    house(a, 1.68, 0.74, 0.24, 0.68, 0);
  } else
    for (let i = 0; i < 5; i++)
      house(
        a,
        i * 1.44 - 2.85,
        0.6,
        Math.sin(i * 4),
        0.79 + 0.28 * Math.sin(i * 5),
        i + 1
      );
  tree(a, -2.68, 0.7, 0.73, 0.85);
  tree(a, 2.68, 0.72, 1.39, 0.73);
}
function sail(g: G, x: number, y: number, z: number, r: number) {
  const a = group(g, x, y, z);
  a.scale.setScalar(r);
  wake(g, x, y, z, r * 1.36, r * 0.56);
  for (let i = 0; i < 3; i++)
    ball(a, '#fffbd4', -0.4 + i * 0.4, 0.176, 0.414, 0.053, 0.053, 0.052);
  cyl(a, red, 0.17, 2.55, 0, 0.114, 0.38, 0, 3).rotation.z = -Math.PI / 2;
  ball(a, blue, 0, 0.09, 0, 1.14, 0.34, 0.48);
  box(a, white, 0, 0.27, 0, 2.36, 0.17, 0.89);
  cyl(a, wood, 0, 1.41, 0, 0.034, 2.35);
  for (let i = 0; i < 2; i++) {
    const shape = new T.Shape();
    shape.moveTo(0, 0.52);
    shape.lineTo(0, i ? 2.31 : 2.64);
    shape.quadraticCurveTo(0.25, 1.55, 1, 0.52);
    const m = mesh(
      a,
      geom(
        'sail' + i,
        () => new T.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false })
      ),
      i ? '#fff2bd' : white,
      i ? 0.08 : -0.08,
      0,
      0
    );
    m.rotation.y = i ? 0 : Math.PI;
  }
}
function lotus(g: G, x: number, y: number, z: number, r: number) {
  const a = group(g, x, y, z);
  a.scale.setScalar(r);
  wake(g, x, y, z, r * 1.02);
  cyl(a, '#70bf17', 0, -0.023, 0, 1, 0.13, 0.99, 36);
  for (let i = 0; i < 14; i++) {
    const b = group(a);
    b.rotation.y = i * 2.4;
    const petal = mesh(
      b,
      geom('lotus', () => {
        const geo = new T.SphereGeometry(1, 16, 12),
          p = geo.attributes.position;
        const tint = [];
        for (let j = 0; j < p.count; j++) {
          const h = p.getY(j);
          p.setXYZ(
            j,
            p.getX(j) * (1 - h * 0.52) + h * h * 0.66,
            h,
            p.getZ(j) * (1 - h * 0.55)
          );
          tint.push(1, 0.68 + h * 0.32, 0.84 + h * 0.16);
        }
        geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
        geo.computeVertexNormals();
        return geo;
      }),
      lotusPaint[i % 2],
      i < 7 ? 0.423 : 0.201,
      i < 7 ? 0.275 : 0.428,
      0
    );
    petal.scale.set(0.098, 0.431, 0.181);
    petal.rotation.z = i < 7 ? -1.06 : -0.494;
  }
  ball(a, gold, 0, 0.485, 0, 0.2);
}
const lotusPaint = ['#ff9dcf', '#fff2ef'].map(
  (color) => new T.MeshStandardMaterial({ color, vertexColors: true })
);
export function home(g: G, aspect: number, fine = true) {
  const small = aspect < 1.07;
  const rand = rng(),
    terrain = group(g);
  const cx = small ? 0 : Math.min(aspect * 0.19, 0.33) * 4.11;
  const hero = group(g, cx, 0, 0);
  hero.rotation.y = Math.atan2(-cx, 5.72);
  const bank = group(terrain, cx);
  bank.rotation.y = hero.rotation.y;
  const scale = small ? Math.min(1, aspect * 1.38) : 1;
  bank.scale.x = scale;
  cyl(bank, '#e29548', 0, -0.5, 0, 1.68, 0.63, 1.92, 64);
  cyl(bank, '#ffdb89', 0, -0.364, 0, 1.895, 0.28, 1.92, 64);
  ring(bank, '#ffdb89', 0, -0.315, 0, 1.811, 0.115);
  cyl(bank, '#87ce25', 0, -0.156, 0, 1.944, 0.14, 1.942, 64);
  ring(bank, '#9add32', 0, -0.137, 0, 1.82, 0.137);
  cyl(bank, mineral('#a3e439', 'grass'), 0, -0.061, 0, 1.863, 0.125, 1.832, 88);
  for (let j = 0; j < 105; j++) {
    const t = j * 2.4,
      x = Math.sin(t),
      z = Math.cos(t);
    const r = 1.35 + Math.sin(j * 7) * 0.42;
    if (z < 0.25 || Math.abs(x) > 0.65)
      tuft(bank, x * r, -0.014, z * r, 0.14 + 0.24 * Math.sin(j * 19) ** 2, j);
    if (j < 48) {
      ball(
        bank,
        j % 3 === 0 ? '#e59949' : '#ffbd5c',
        x * 1.82,
        -0.433,
        z * 1.82,
        0.096,
        0.081,
        0.096,
        10
      );
    }
  }
  for (let i = 0; i < 65; i++) {
    const a = i * 2.4,
      d = 1.54 + rand() * 0.27,
      x = d * Math.sin(a),
      z = d * Math.cos(a);
    if (z < 0.34 || Math.abs(x) > 1.31) {
      const h = 0.08 + rand() * 0.33;
      tuft(bank, x, h * 0.34, z + 0.12, h + 0.18, i);
      ball(bank, i % 3 ? '#66bd1e' : '#36a533', x, h * 0.2, z, 0.32, h, 0.28);
      if (i % 2 === 0)
        flower(
          bank,
          x,
          h,
          z + 0.13,
          0.059 + rand() * 0.064,
          i % 4 ? white : '#ffcc12'
        ).rotation.x = -0.53;
    } else if (i % 3 === 0 && Math.abs(x) > 0.64) {
      flower(bank, x, 0.05, z, 0.059, i % 2 ? white : '#ffc215').rotation.x =
        -1;
    } else ball(bank, '#b8eb44', x, 0.003, z, 0.045, 0.009, 0.073, 8);
  }
  for (const k of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      ball(
        bank,
        i % 2 ? '#49a822' : '#a4e525',
        k * (1.56 + 0.21 * Math.sin(i)),
        0.18,
        -0.67 + rand() * 0.67,
        0.13,
        0.32 + rand() * 0.28,
        0.093
      ).rotation.z = k * (i * 0.49 - 1.23);
    }
    for (let i = 0; i < 5; i++)
      ball(
        bank,
        '#efd6a6',
        k * (1.44 + i * 0.14),
        -0.6,
        1.15 - i * 0.28,
        0.32,
        0.27 + rand() * 0.12,
        0.35
      );
  }
  blob(hero, 0, 0.012, 0, 0.82, 0.58, 0.54);
  blob(hero, 0, 0.016, 0.04, 0.58, 0.29, 0.56);
  const ocean = sea(g, -0.65, true, fine);
  // White glints on the surface remain visible from the shallow title camera.
  const shine = group(g);
  for (let i = 0; i < 18; i++) {
    const x = (rand() - 0.5) * 10,
      z = -rand() * 6.7;
    const spark = group(shine, x, -0.557, z);
    const r = 0.042 + rand() * 0.056;
    ball(spark, '!#ffffff', 0, 0, 0, r, 0.011, 0.011, 8);
    ball(spark, '!#ffffff', 0, 0, 0, 0.011, r * 1.36, 0.011, 8);
  }
  batch(shine, false);
  const surf = wake(terrain, cx, -0.65, 0, 2.1);
  const edge = Math.tan(0.342) * aspect;
  coast(terrain, edge * 19 * 0.756, -0.64, -13, small ? 0.34 : 0.666, true);
  coast(terrain, -edge * 18 * 0.91, -0.64, -12, small ? 0.42 : 0.79);
  sail(terrain, small ? -0.99 : edge * 15 * 0.012, -0.66, -9, 0.44);
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 5;
    cloud(
      terrain,
      x,
      1.55 + Math.sin(i * 7) * 0.6,
      -43 + 5 * Math.sin(i),
      1 + rand() * 1.4,
      '#daf1ff'
    );
  }
  for (let j = 0; j < 15; j++) {
    cloud(
      terrain,
      ((j % 5) - 2 + 0.32 * Math.sin(j)) * edge * 22,
      3.85 + Math.sin(j * 1.83) * 1.92,
      -18 - 2 * (j % 4),
      0.33 + rand() * 0.71
    );
  }
  for (let i = 0; i < 15; i++) {
    const k = i % 2 ? 1 : -1;
    lotus(
      terrain,
      k * (1.65 + rand() * 5),
      -0.605,
      -5 + rand() * 7.7,
      0.22 + rand() * 0.39
    );
  }
  for (const k of [-1, 1]) {
    const x = k * edge * 3.65;
    for (let i = 0; i < 18; i++) {
      const v = x + k * (rand() - 0.38) * 1.39,
        z = 2.05 + rand() * 0.82;
      ball(
        terrain,
        i % 2 ? '#55b931' : '#228c37',
        v,
        -0.35,
        z,
        0.44,
        0.45,
        0.46
      );
      ball(
        terrain,
        i % 2 ? '#a1db1b' : '#55b922',
        v,
        -0.13,
        z,
        0.154,
        0.25 + rand() * 0.33,
        0.105
      ).rotation.z = rand() * 2 - 1;
      tuft(terrain, v, -0.19, z + 0.21, 0.55 + Math.cos(i) * 0.21, i);
      if (i % 4 === 0)
        flower(
          terrain,
          v,
          0.04,
          z + 0.23,
          0.114,
          i % 8 ? white : '#ffca15'
        ).rotation.x = -0.55;
    }
  }
  batch(terrain);
  return {
    hero,
    ocean: (t: number) => {
      ocean(t);
      surf.rotation.z = t * 0.088;
      surf.scale.setScalar(2.1 + 0.045 * Math.sin(t * 2));
      shine.position.y = 0.05 * Math.sin(t * 2);
    }
  };
}
export function dock(
  g: G,
  cx: number,
  s: number,
  w: number,
  l: number,
  flag = false
) {
  const a = group(g, cx, 0, -s),
    n = Math.round(l / 0.78);
  for (let i = 0; i < n; i++) {
    const z = ((i + 0.5) * l) / n - l / 2;
    box(
      a,
      mineral(i % 2 ? '#f9b268' : '#ffbe76', 'wood', i % 4),
      0,
      -0.175,
      z,
      w,
      0.35,
      l / n - 0.017,
      0.068
    );
    for (const k of [-1, 1])
      cyl(a, wood, k * (w / 2 - 0.48), 0.003, z, 0.067, 0.008);
  }
  for (const k of [-1, 1]) {
    box(a, blue, (k * w) / 2, -0.45, 0, 0.66, 0.68, l, 0.28);
    for (let j = 0; j <= 3; j++) {
      const x = (k * w) / 2,
        z = (j / 3 - 0.5) * l;
      cyl(a, wood, x, -0.27, z, 0.21, 1.79);
      cyl(a, gold, x, 0.69, z, 0.225, 0.18);
      cyl(a, white, x, 0.5, z, 0.254, 0.16);
      if (j < 3)
        for (let q = 0; q < 8; q++) {
          const sag = (q: number) => 0.51 - 0.29 * Math.sin((q * Math.PI) / 8);
          rod(
            a,
            white,
            x,
            sag(q),
            z + (l * q) / 24,
            x,
            sag(q + 1),
            z + (l * (q + 1)) / 24,
            0.058
          );
        }
      if (flag && j === 3) {
        cyl(a, gold, x, 1.58, z, 0.07, 2.1);
        ball(a, gold, x, 2.69, z, 0.165);
        cyl(a, gold, x - k * 0.69, 2.16, z, 0.52, 1.31, 0, 3).rotation.z =
          (k * Math.PI) / 2;
      }
    }
    for (const j of [0, 1])
      for (const b of [-1, 1])
        box(
          a,
          white,
          k * w * 0.25 + b * 0.42,
          0.009,
          -l / 2 + 1.45 + j * 0.76,
          1.07,
          0.014,
          0.34,
          0.005
        ).rotation.y = -b * 0.48;
  }
}
export function bunting(g: G, w: number, s: number, y: number) {
  for (const k of [-1, 1]) cyl(g, gold, k * w, y / 2, -s, 0.099, y);
  for (let i = 0; i < 16; i++) {
    const x = (i / 8 - 1) * w,
      b = (i + 1) / 8 - 1,
      v = y - 1 + (x / w) ** 2;
    rod(g, white, x, v, -s, b * w, y - 1 + b * b, -s, 0.032);
    cyl(
      g,
      [red, gold, blue, leaf][i % 4],
      x + w / 16,
      v - 0.36,
      -s,
      0.012,
      0.78,
      w / 16,
      3
    );
  }
}
export function lagoon(g: G, fine = true) {
  const staticWorld = group(g);
  docks.forEach(([x, s, w, d], i) =>
    dock(staticWorld, x, s, w, d, i === 1 || i === 2)
  );
  bunting(staticWorld, 7, 102, 5);
  const harbor = regatta(g, staticWorld);
  for (let i = 0; i < 5; i++) {
    coast(staticWorld, i % 2 ? 23 : -22, -1, -61 - i * 12, 1.46);
    sail(staticWorld, i % 2 ? -12 : 12, -1, -53 - 10 * i, 1.1);
  }
  for (let i = 0; i < 12; i++)
    cloud(
      staticWorld,
      Math.sin(i * 2) * 54,
      8 + Math.cos(i * 4) * 4,
      -131 + 10 * Math.cos(i),
      2.94
    );

  lighthouse(staticWorld, 0, 0, -108, 2);
  for (let i = 0; i < 4; i++)
    coast(staticWorld, i % 2 ? 20 : -20, -1, -7 - i * 13, 1.95);
  sail(staticWorld, 11, -1, -26, 1.22);
  for (let i = 0; i < 22; i++) {
    cloud(
      staticWorld,
      Math.sin(i * 9) * 55,
      10 + 4 * Math.sin(i * 5),
      -77 + 19 * Math.cos(i),
      2.38
    );
    lotus(
      staticWorld,
      (i % 2 ? 1 : -1) * (9 + 2 * Math.sin(i * 3)),
      -1,
      -i * 2.48,
      0.86
    );
  }
  for (const [x, s] of lilies) wake(staticWorld, x, -1, -s, 2.22);
  for (const [x, s] of stones) wake(staticWorld, x, -1, -s, 2.69, 2.46);
  wake(staticWorld, -3.6, -1, -13, 4.67, 7.18);
  const pivot = group(g, -3.6, 0.22, -13);
  for (let j = 0; j < 16; j++) {
    const a = (tau * j) / 16;
    rod(
      pivot,
      '#62de6b',
      0,
      0.003,
      0,
      Math.sin(a) * 3.75,
      0.004,
      -Math.cos(a) * 6.21,
      0.017
    );
  }
  cyl(pivot, '#83eb62', 0, 0.005, 0, 0.28, 0.014);
  for (const k of [-1, 1]) {
    cyl(pivot, '#ec9212', k * 4.05, -0.24, 0, 0.42, 0.123).rotation.z =
      Math.PI / 2;
    cyl(pivot, gold, k * 4.12, -0.24, 0, 0.271, 0.127).rotation.z = Math.PI / 2;
  }
  cyl(pivot, '#37cc5f', 0, -0.246, 0, 4.05, 0.48, 4.05, 56).scale.z = 6.65;
  ring(pivot, '#95ee60', 0, -0.052, 0, 4, 0.057).scale.y = 1.65;
  batch(pivot);
  cyl(staticWorld, '#40ae38', -3.6, -0.72, -13, 1.5, 1.49, 0.6);
  const pads = lilies.map(([x, s]) => {
    const a = group(g, x, 0, -s);
    const shape = geom(
      'smallpad',
      () => new T.CylinderGeometry(2, 2, 0.32, 52, 1, false, 0.82, 5.97)
    );
    mesh(a, shape, '#b0e828', 0, -0.16, 0);
    const veins = group(a);
    for (let n = 0; n < 11; n++) {
      const ang = 0.92 + n * 0.55;
      rod(
        veins,
        '#d6f851',
        0,
        0.002,
        0,
        1.79 * Math.sin(ang),
        0.002,
        1.79 * Math.cos(ang),
        0.012
      );
    }
    batch(veins);
    const foam = group(a);
    for (let i = 0; i < 14; i++)
      ball(
        foam,
        '#f2ffff',
        2 * Math.cos(i * 2.4),
        0.19 * Math.sin(i),
        2 * Math.sin(i * 2.4),
        0.111
      );
    batch(foam, false);
    return { a, foam };
  });
  for (const [x, s] of stones) {
    box(staticWorld, '#1abb9d', x, -0.756, -s, 4, 1.28, 3.4, 0.3);
    box(staticWorld, '#4ee489', x, -0.224, -s, 4, 0.448, 3.4, 0.22);
  }
  const wave = group(g, 0, 0, -38.4);
  for (let j = 0; j < 64; j++) {
    const z = j * 0.3 - 9.6,
      y = 0.79 + 0.17 * Math.sin(j * 0.54);
    ball(wave, '#13cfe1', 0, -0.32, z, 0.71, y + 0.27, 0.55);
    ball(wave, white, 0.22, y - 0.11, z, 0.37, 0.18, 0.34);
    ball(wave, white, 1.76, -0.92, z, 0.18, 0.1, 0.42);
  }
  batch(wave, false);
  batch(staticWorld);
  const ocean = sea(g, -1, false, fine);
  return (w: World) => {
    ocean(w.t);
    harbor(w.t);
    pivot.rotation.x = Math.atan(w.tilt);
    wave.position.x = waveX(w.t);
    pads.forEach(({ a, foam }, i) => {
      const t = w.t - w.pads[i];
      a.position.y = padHeight(t);
      foam.visible = t < 3.5;
      foam.position.y = 0.24 + 0.19 * Math.sin(w.t * 24);
    });
  };
}

// Twin ferry lanes, a tidal wheel and a crest travelling against the runners.
function regatta(g: G, port: G) {
  const teal = '#0286a9',
    coral = '#ff5238';
  const boats = ferries.flatMap((s, i) =>
    [-1, 1].map((side) => {
      const boat = group(g, 0, 0, -s),
        paint = side === 1 ? coral : teal,
        half = side === 1 ? 1.66 : 2.1;
      box(boat, paint, 0, -0.64, 0, half * 2, 1.1, 4.1, 0.48, 4);
      box(boat, white, 0, -0.4, 0, half * 2 + 0.055, 0.24, 4.14, 0.11);
      for (let j = 0; j < 7; j++)
        box(
          boat,
          mineral(j % 2 ? '#ffc681' : '#ffd590', 'wood'),
          0,
          -0.096,
          (j - 3) * 0.57,
          half * 2 - 0.09,
          0.192,
          0.555,
          0.048
        );
      for (const k of [-1, 1]) {
        for (const d of [-1, 1]) {
          const wheel = ring(
            boat,
            '#273c64',
            k * (half + 0.04),
            -0.55,
            d * 1.21,
            0.34,
            0.12
          );
          wheel.rotation.y = Math.PI / 2;
          wheel.rotation.x = 0;
          cyl(boat, paint, k * (half - 0.18), 0.027, d * 1.72, 0.125, 0.19);
          ball(
            boat,
            white,
            k * (half - 0.18),
            0.135,
            d * 1.72,
            0.12,
            0.051,
            0.12
          );
        }
        for (let n = -1; n <= 1; n++)
          box(
            boat,
            paint,
            k * 0.46,
            0.017,
            n * 0.73,
            1.21,
            0.027,
            0.27,
            0.014
          ).rotation.y = -k * 0.58;
      }
      batch(boat);
      wake(boat, 0, -1, 0, half + 0.7, 2.71);
      return { boat, i, side };
    })
  );
  const base = group(port, 0, 0, -74);
  cyl(base, teal, 0, -0.61, 0, 5.2, 1.1, 5.4, 72);
  cyl(base, mineral('#ffbf6a', 'wood'), 0, -0.111, 0, 5.39, 0.222, 5.39, 72);
  ring(base, white, 0, 0, 0, 5.25, 0.085);
  ring(base, teal, 0, 0.008, 0, 4.73, 0.047);
  ring(base, white, 0, 0.008, 0, 2.11, 0.046);
  for (let j = 0; j < 40; j++) {
    const pivot = group(base);
    pivot.rotation.y = (tau * j) / 40;
    box(
      pivot,
      j % 2 ? white : coral,
      0,
      0.021,
      -4.96,
      0.63,
      0.041,
      0.28,
      0.018
    );
    if (j % 5 === 0) {
      box(pivot, teal, 0, 0.013, -3.4, 0.092, 0.025, 1.82, 0.01);
      ball(pivot, white, 0, 0.035, -2.51, 0.116, 0.04, 0.116);
    }
  }
  wake(port, 0, -1, -74, 5.92);
  const spin = group(g, 0, 0, -74);
  cyl(spin, coral, 0, 0.4, 0, 0.5, 0.78);
  ball(spin, gold, 0, 0.83, 0, 0.48, 0.27, 0.48);
  for (const k of [-1, 1]) {
    for (let j = 0; j < 10; j++)
      cyl(
        spin,
        j % 2 ? coral : white,
        0,
        0.41,
        k * (0.55 + j * 0.51),
        0.262,
        0.52
      ).rotation.x = Math.PI / 2;
    ball(spin, coral, 0, 0.41, k * 5.35, 0.27);
  }
  batch(spin);
  const surf = group(g);
  for (let j = -27; j <= 27; j++) {
    const x = j * 0.29,
      y = 0.54 + 0.1 * Math.sin(j * 1.42);
    ball(surf, '#05b9de', x, -0.34, 0, 0.49, y + 0.36, 0.47);
    ball(surf, white, x, y, 0.13, 0.37, 0.17, 0.28);
    ball(surf, white, x, -0.91, 0.87 + 0.17 * Math.sin(j), 0.29, 0.18, 0.49);
  }
  batch(surf, false);
  return (t: number) => {
    boats.forEach(({ boat, i, side }) => (boat.position.x = boatX(i, t, side)));
    spin.rotation.y = -oarAngle(t);
    surf.position.z = -swell(t);
    surf.position.y =
      -1.9 * (1 - clamp(Math.min(swell(t) - 79.5, 98.9 - swell(t)), 0, 1));
  };
}
