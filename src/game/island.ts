import {
  T,
  group,
  ball,
  box,
  cyl,
  rod,
  mesh,
  ring,
  paint,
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
  lilies,
  stones,
  padHeight,
  waveX,
  type World
} from './sim.ts';
type G = T.Object3D;
const white = '#fffaf1',
  pink = '#ff739a',
  blue = '#1573d8',
  gold = '#ffba10',
  red = '#ff4934',
  wood = '#c57237',
  leaf = '#65bb22';
export function rng(seed = 512) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function cloud(
  g: G,
  x: number,
  y: number,
  z: number,
  r: number,
  c = white
) {
  for (let i = -2; i <= 2; i++)
    ball(
      g,
      c,
      x + i * r * 0.73,
      y + (Math.abs(i) === 1 ? 0.26 : i === 0 ? 0.46 : 0) * r,
      z + Math.cos(i * 7) * 0.35 * r,
      r * (i === 0 ? 1.07 : 0.89),
      r * (i === 0 ? 1.02 : 0.54),
      r * 0.74,
      16
    );
}
export function sky(scene: T.Scene, round: number) {
  const stops =
    round === 4
      ? ['#fb8ba9', '#ffd392', '#e9a7d9', '#b180cc']
      : round === 3
        ? ['#7255e3', '#97d2ff', '#ffe1fd', '#a89cfa']
        : round === 2
          ? ['#75abff', '#ffcdb8', '#ffe8bd', '#fd9689']
          : ['#33adff', '#8edfff', '#fffbdc', '#c0faff'];
  scene.background = texture(8, 512, (c) => {
    const grad = c.createLinearGradient(0, 0, 0, 512);
    [0, 0.29, 0.51, 1].forEach((n, i) => grad.addColorStop(n, stops[i]));
    c.fillStyle = grad;
    c.fillRect(0, 0, 8, 512);
  });
  scene.fog = new T.FogExp2(
    round === 4
      ? '#ffc5cf'
      : round === 3
        ? '#ead9ff'
        : round === 2
          ? '#ffe1ce'
          : '#b6efff',
    round === 0 ? 0.011 : 0.009
  );
}
let water: T.MeshBasicMaterial;
export function sea(g: G, Y: number, home = false, fine = true) {
  if (!water) {
    const map = texture(512, 512, (c) => {
      const rand = rng(),
        pts = Array.from({ length: 70 }, () => [rand() * 512, rand() * 512]),
        data = c.createImageData(512, 512);
      for (let y = 0; y < 512; y++)
        for (let x = 0; x < 512; x++) {
          const u =
              x + 6 * Math.cos(y * 0.073) + 4 * Math.sin(y * 0.147 + x * 0.061),
            v = y + 8 * Math.sin(x * 0.061);
          let a = 1e8,
            b = a;
          for (const p of pts) {
            const dx = Math.abs(p[0] - u),
              dy = Math.abs(p[1] - v),
              d = Math.min(dx, 512 - dx) ** 2 + Math.min(dy, 512 - dy) ** 2;
            if (d < a) {
              b = a;
              a = d;
            } else if (d < b) b = d;
          }
          const i = 4 * (x + 512 * y),
            f = Math.exp((Math.sqrt(a) - Math.sqrt(b)) * 0.26);
          const shade =
            205 +
            12 * Math.sin(y * 0.123 + x * 0.061) +
            8 * Math.cos(x * 0.0245 - y * 0.061);
          data.data.set(
            [shade + 48 * f, shade + 48 * f, shade + 48 * f, 255],
            i
          );
        }
      c.putImageData(data, 0, 0);
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(44, 46);
    water = new T.MeshBasicMaterial({ map, vertexColors: true });
  }
  const geo = new T.PlaneGeometry(240, 240, 32, 144);
  geo.rotateX(-Math.PI / 2);
  const vs = geo.attributes.position,
    arr = [];
  for (let j = 0; j < vs.count; j++) {
    const d = home ? -vs.getZ(j) : Math.abs(vs.getX(j)) * 0.42;
    const c = new T.Color('#3cffe6')
      .lerp(new T.Color('#00dafa'), clamp(d / 7, 0, 1))
      .lerp(new T.Color('#007ae0'), clamp((d - 3) / 19, 0, 1));
    arr.push(...c.toArray());
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(arr, 3));
  mesh(g, geo, water, 0, Y, 0);
  const glints = group(g, 0, Y + 0.029),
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
    water.map!.offset.set(t * 0.003, t * 0.002);
    glints.position.x = Math.sin(t) * 0.16;
    glints.scale.y = 1 + 0.6 * Math.sin(t * 3);
  };
}
export function tree(
  g: G,
  x: number,
  y: number,
  z: number,
  r: number,
  orange = false
) {
  const a = group(g, x, y, z);
  a.scale.setScalar(r);
  rod(a, '#975525', 0, -0.1, 0, -0.18, 1.32, 0, 0.16);
  rod(a, '#975525', -0.13, 0.77, 0, 0.55, 1.48, 0, 0.092);
  for (let i = 0; i < 7; i++) {
    const ang = (i * tau) / 7,
      b = Math.sin(ang),
      d = Math.cos(ang);
    ball(
      a,
      [leaf, '#4da729', '#83c420'][i % 3],
      b * 0.59,
      1.68 + 0.15 * Math.sin(3 * i),
      d * 0.59,
      0.61,
      0.57,
      0.62
    );
    ball(
      a,
      orange ? '#ff8a0b' : '#ffda09',
      b * 1.1,
      1.45 + 0.18 * Math.cos(4 * i),
      d * 1.1,
      0.177,
      0.2,
      0.177
    );
  }
  ball(a, leaf, 0, 2.1, 0, 0.91, 0.73, 0.91);
}
function house(g: G, x: number, y: number, z: number, r: number, i: number) {
  const a = group(g, x, y, z);
  a.scale.setScalar(r);
  a.rotation.y = 0.28;
  box(a, white, 0, 0.97, 0, 2, 2.08, 1.9, 0.13);
  if (i % 2) ball(a, blue, 0, 2, 0, 0.99, 0.92, 0.94, 24);
  else
    for (const k of [-1, 1])
      box(a, '#f8843d', k * 0.54, 2.14, 0, 1.27, 0.18, 2.12).rotation.z =
        -k * 0.34;
  for (const k of [-1, 1])
    box(a, '#1451a3', k * 0.51, 1.31, 0.954, 0.31, 0.59, 0.12, 0.06);
  box(a, blue, 0, 0.38, 0.954, 0.42, 0.87, 0.13, 0.065);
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
    ball(a, leaf, b * 0.83, 0.68, d * 0.9, 0.75, 0.75, 0.72);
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
  cyl(a, '#8bda13', 0, 0, 0, 1, 0.095);
  for (let i = 0; i < 10; i++) {
    const b = group(a);
    b.rotation.y = i * 2.4;
    ball(
      b,
      i % 2 ? pink : '#ffbed1',
      0.32,
      0.35,
      0,
      0.17,
      0.41,
      0.22
    ).rotation.z = -0.19 - (i % 3) * 0.41;
  }
  ball(a, gold, 0, 0.47, 0, 0.27);
}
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
  cyl(bank, '#9add32', 0, -0.062, 0, 1.85, 0.124, 1.807, 64);
  for (let i = 0; i < 65; i++) {
    const a = i * 2.4,
      d = 1.54 + rand() * 0.27,
      x = d * Math.sin(a),
      z = d * Math.cos(a);
    if (z < 0.34 || Math.abs(x) > 1.31) {
      const h = 0.08 + rand() * 0.33;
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
  for (let i = 0; i < 4; i++)
    ring(
      terrain,
      i % 2 ? '!#c5ffff' : '!#68fff6',
      cx,
      -0.633,
      0,
      2 + i * 0.14,
      0.022
    );
  const edge = Math.tan(0.342) * aspect;
  coast(terrain, edge * 19 * 0.756, -0.64, -13, small ? 0.34 : 0.666, true);
  coast(terrain, -edge * 18 * 0.91, -0.64, -12, small ? 0.42 : 0.79);
  sail(terrain, small ? -0.99 : edge * 15 * 0.012, -0.66, -9, 0.44);
  for (let j = 0; j < 15; j++) {
    cloud(
      terrain,
      ((j % 5) - 2 + 0.32 * Math.sin(j)) * edge * 22,
      3.2 + Math.sin(j * 1.83) * 1.84,
      -18 - 2 * (j % 4),
      0.45 + rand() * 0.91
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
      i % 2 ? '#f9b268' : '#ffbe76',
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
      if (j < 3) rod(a, white, x, 0.51, z, x, 0.51, z + l / 3, 0.058);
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
  docks.forEach(([x, s, w, d], i) => dock(staticWorld, x, s, w, d, i === 1));
  bunting(staticWorld, 7, 51, 4);
  lighthouse(staticWorld, 0, 0, -55, 2);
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
  const pivot = group(g, -3.6, 0.22, -13);
  cyl(pivot, '#37cc5f', 0, -0.246, 0, 4.05, 0.48, 4.05, 56).scale.z = 6.65;
  ring(pivot, '#95ee60', 0, -0.052, 0, 4, 0.057).scale.y = 1.65;
  cyl(staticWorld, '#40ae38', -3.6, -0.72, -13, 1.5, 1.49, 0.6);
  for (const k of [-1, 1])
    cyl(
      staticWorld,
      gold,
      -3.6 + k * 4.04,
      -0.024,
      -13,
      0.33,
      0.19
    ).rotation.z = Math.PI / 2;
  const pads = lilies.map(([x, s]) => {
    const a = group(g, x, 0, -s);
    const shape = geom(
      'smallpad',
      () => new T.CylinderGeometry(2, 2, 0.32, 52, 1, false, 0.82, 5.97)
    );
    mesh(a, shape, '#b0e828', 0, -0.16, 0);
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
    return { a, foam };
  });
  for (const [x, s] of stones)
    box(staticWorld, '#39d581', x, -0.64, -s, 4, 1.28, 3.4, 0.3);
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
