import {
  T,
  mesh,
  ball,
  box,
  group,
  cyl,
  geom,
  texture,
  rod,
  ring
} from './art.ts';
import { tau } from './sim.ts';
type G = T.Object3D;
export function randomStream(seed = 512) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const stock = new Map<string, T.MeshStandardMaterial>();
function finish(key: string, factory: () => T.MeshStandardMaterial) {
  if (!stock.has(key)) stock.set(key, factory());
  return stock.get(key)!;
}
// A low-contrast, repeatable surface finish. Relief and colour share a grain.
export function mineral(color: string, kind = 'stone', variation = 0) {
  return finish(kind + color + variation, () => {
    const wood = kind === 'wood',
      road = kind === 'path',
      grass = kind === 'grass';
    const rand = randomStream(120 + variation);
    const map = texture(wood ? 1024 : 512, wood ? 128 : 512, (c) => {
      const { width: w, height: h } = c.canvas;
      c.fillStyle = '#f9f9f9';
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < (wood ? 230 : 9000); j++) {
        const x = rand() * w,
          y = rand() * h;
        c.fillStyle =
          rand() < 0.5
            ? '#ffffff70'
            : grass
              ? '#78a42e26'
              : wood
                ? '#932e0730'
                : '#a3624826';
        c.beginPath();
        if (wood) {
          const dx = rand() * 135 + 14;
          c.moveTo(x, y);
          c.bezierCurveTo(x + dx * 0.35, y - 6, x + dx * 0.8, y + 4, x + dx, y);
          c.bezierCurveTo(
            x + dx * 0.7,
            y + 6 * rand(),
            x + dx * 0.35,
            y - 4,
            x,
            y + 0.95
          );
        } else
          c.ellipse(
            x,
            y,
            0.4 + rand() * 2.4,
            0.3 + rand() * (grass ? 4 : 1.9),
            rand() * 2,
            0,
            tau
          );
        c.fill();
      }
      if (wood) {
        for (let k = 0; k < 4; k++) {
          const x = rand() * w,
            y = rand() * h;
          for (let n = 0; n < 4; n++) {
            c.beginPath();
            c.ellipse(x, y, 6 + n * 6, 2 + n * 2, 0.016, 0, tau);
            c.strokeStyle = '#b54b1433';
            c.lineWidth = 1.2;
            c.stroke();
          }
        }
      }
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 8;
    if (grass) map.repeat.set(2, 2);
    if (wood) map.repeat.set(2, 1);
    return new T.MeshStandardMaterial({
      color,
      map,
      vertexColors: road,
      bumpMap: map,
      bumpScale: wood ? 0.004 : grass ? 0.002 : 0.011,
      roughness: 0.82
    });
  });
}
const foliage = [
  '#368b34',
  '#56ac20',
  '#84c625',
  '#b3d92f',
  '#1d8841',
  '#4cb749'
];
function frond() {
  const pos = [],
    idx = [],
    tint = [];
  for (let j = 0; j <= 8; j++) {
    const t = j / 8;
    // Closed, lenticular cross-section with a curved midrib and soft edges.
    const w = Math.sin(Math.PI * t) ** 0.61 * (0.31 - 0.06 * t);
    for (let k = 0; k < 8; k++) {
      const angle = (tau * k) / 8;
      const s = Math.sin(angle);
      pos.push(
        w * s,
        t,
        0.24 * Math.sin(Math.PI * t) -
          0.19 * t * t +
          (Math.cos(angle) * 0.28 - s * s * 0.31) * w
      );
      const f = 0.53 + t * 0.58;
      tint.push(f + (k === 0 ? 0.15 : 0), f + (k === 0 ? 0.07 : 0), f * 0.83);
      const n = j * 8 + k;
      const next = j * 8 + ((k + 1) % 8);
      if (j > 1) idx.push(n - 8, next - 8, next);
      if (j > 0 && j < 8) idx.push(n - 8, next, n);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
export function blade(
  g: G,
  x: number,
  y: number,
  z: number,
  r: number,
  yaw: number,
  lean: number,
  tone: number
) {
  const color = foliage[tone % foliage.length];
  const mat = finish(
    color,
    () =>
      new T.MeshStandardMaterial({
        color,
        vertexColors: true,
        roughness: 0.57
      })
  );
  const m = mesh(g, geom('frond', frond), mat, x, y, z);
  m.rotation.set(lean, yaw, 0, 'YXZ');
  m.scale.setScalar(r);
  return m;
}
export function tuft(
  g: G,
  x: number,
  y: number,
  z: number,
  r: number,
  j: number
) {
  for (let i = 0; i < 7; i++)
    blade(
      g,
      x,
      y,
      z,
      r * (0.64 + 0.3 * Math.sin(i * 7 + j)),
      i * 2.4 + j,
      0.3 + i * 0.217,
      (i + j) % 4
    );
}
export function groveTree(
  g: G,
  x: number,
  y: number,
  z: number,
  r: number,
  orange = false,
  apple = false
) {
  const a = group(g, x, y, z);
  const rand = randomStream(Math.floor(1789 * x + z * 123));
  a.rotation.y = rand() * 0.8;
  a.scale.setScalar(r);
  const bark = '#9d562a';
  cyl(a, bark, -0.07, 0.47, 0, 0.204, 1.26, 0.124, 14).rotation.z = 0.13;
  for (let i = 0; i < 6; i++) {
    const t = i * 2.4,
      s = Math.sin(t),
      c = Math.cos(t),
      d = i === 5 ? 0 : 0.7;
    const u = d * s,
      v = d * c,
      h = i === 5 ? 2.26 : 1.65 + rand() * 0.36;
    rod(a, bark, -0.12, 0.82, 0, u, h, v, 0.084);
    ball(
      a,
      apple ? '#527528' : i % 2 ? '#377a28' : '#468926',
      u,
      h - 0.04,
      v,
      0.54,
      0.454,
      0.5,
      12
    );
    for (let j = 0; j < 17; j++) {
      const az = j * 2.4 + t,
        b = 0.45 + 2 * (j / 17);
      const dx = Math.sin(az) * Math.sin(b),
        dz = Math.cos(az) * Math.sin(b);
      blade(
        a,
        u + dx * 0.24,
        h + 0.29 * Math.cos(b),
        v + dz * 0.24,
        0.44 + rand() * 0.29,
        az,
        b * 0.84,
        Math.floor(rand() * 3) + (b < 1 ? 1 : 0)
      );
    }
    for (let j = 0; j < 3; j++) {
      const az = t + (j - 1) * 1.1,
        dx = Math.sin(az),
        dz = Math.cos(az),
        px = u + dx * 0.56,
        pz = v + dz * 0.56,
        py = h - 0.13 + rand() * 0.38;
      const fruit = group(a, px, py, pz);
      fruit.rotation.z = (rand() - 0.5) * 0.74;
      rod(fruit, bark, 0, 0.11, 0, 0, 0.25, 0, 0.019);
      ball(
        fruit,
        apple ? '#f42739' : orange ? '#ff8a0b' : '#ffda09',
        0,
        0,
        0,
        0.155,
        orange ? 0.153 : 0.201,
        0.155,
        16
      );
      blade(fruit, 0, 0.19, 0, 0.25, az + 1, 1.65, 2);
    }
  }
  tuft(a, 0, 0, 0, 0.6, 8);
}
export function villa(
  g: G,
  x: number,
  y: number,
  z: number,
  r: number,
  i: number
) {
  const a = group(g, x, y, z);
  a.scale.setScalar(r);
  a.rotation.y = 0.22 - 0.41 * (i % 2);
  const white = '#fff8ed',
    blue = '#1979cb',
    ink = '#10417c',
    terra = '#fa7040';
  box(a, white, 0, 0.954, 0, 2, 2.03, 1.87, 0.095);
  box(a, '#fff4d8', 0, 1.969, 0, 2.09, 0.15, 1.98, 0.056);
  if (i % 2) {
    ball(a, blue, 0, 1.97, 0, 0.988, 0.858, 0.95, 36);
    ring(a, '#59bcff', 0, 2.03, 0, 0.953, 0.042).scale.y = 0.967;
    ball(a, '#ffc647', 0, 2.851, 0, 0.074);
  } else
    for (const k of [-1, 1]) {
      box(a, terra, k * 0.55, 2.165, 0, 1.24, 0.122, 2.13).rotation.z =
        -k * 0.34;
      for (let j = 0; j <= 12; j++) {
        rod(
          a,
          j % 2 ? '#ff8952' : '#ef622e',
          k * 0.02,
          2.408,
          j / 6 - 1,
          k * 1.15,
          2.01,
          j / 6 - 1,
          0.078
        );
      }
    }
  for (let side = 0; side < 4; side++) {
    const face = group(a);
    face.rotation.y = (side * Math.PI) / 2;
    const d = side % 2 ? 1 : 0.949;
    if (side === 0) {
      box(face, ink, 0, 0.371, d, 0.457, 0.76, 0.072);
      ball(face, ink, 0, 0.711, d, 0.227, 0.22, 0.047, 20);
      box(face, blue, 0, 0.37, d + 0.044, 0.39, 0.72, 0.041);
      box(face, white, 0, 0.064, d + 0.14, 0.65, 0.128, 0.38, 0.034);
      ball(face, '#ffbf28', 0.12, 0.39, d + 0.08, 0.039);
    }
    for (const k of [-1, 1]) {
      const u = k * 0.497;
      box(face, ink, u, 1.295, d, 0.296, 0.418, 0.068, 0.03, 1);
      ball(face, ink, u, 1.472, d, 0.148, 0.154, 0.037, 20);
      box(face, '#ffefd8', u, 1.07, d + 0.037, 0.511, 0.084, 0.185, 0.026, 1);
      for (const h of [-1, 1])
        box(
          face,
          blue,
          u + h * 0.217,
          1.301,
          d + 0.027,
          0.113,
          0.456,
          0.062,
          0.013,
          1
        );
      box(face, '#ade5fc', u, 1.335, d + 0.036, 0.02, 0.456, 0.019, 0.004, 1);
      box(face, '#ade5fc', u, 1.391, d + 0.036, 0.292, 0.02, 0.019, 0.004, 1);
      if (side === 0) {
        box(face, '#da6840', u, 1.15, d + 0.11, 0.434, 0.126, 0.159, 0.04, 1);
        for (let j = 0; j < 6; j++)
          ball(
            face,
            j % 2 ? '#fa4985' : '#58ac24',
            u + j * 0.077 - 0.19,
            1.205 + (j % 2) * 0.047,
            d + 0.14,
            0.067,
            0.068,
            0.067,
            9
          );
      }
    }
  }
}
export function beacon(g: G) {
  const navy = '#15547b';
  for (const y of [3.56, 3.81, 3.99]) ring(g, navy, 0, y, 0, 0.828, 0.028);
  for (let i = 0; i < 14; i++) {
    const a = (tau * i) / 14;
    cyl(g, navy, 0.83 * Math.sin(a), 3.72, 0.83 * Math.cos(a), 0.024, 0.53);
  }
  ring(g, '#cc3022', 0, 4.36, 0, 0.62, 0.076);
  ring(g, '#ffc844', 0, 3.585, 0, 0.51, 0.053);
  for (let j = 0; j < 4; j++)
    for (const k of [-1, 1]) {
      const f = group(g);
      f.rotation.y = (j * Math.PI) / 2 + k * 0.36;
      box(f, navy, 0, 1.042, 0.804, 0.145, 0.282, 0.037, 0.064);
    }
  box(g, navy, 0, 0.39, 0.914, 0.417, 0.78, 0.115, 0.06);
  ball(g, navy, 0, 0.733, 0.89, 0.203, 0.207, 0.107);
}
