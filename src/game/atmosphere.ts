import { T, geom, mesh, texture } from './art.ts';
import { tau } from './sim.ts';
import { randomStream } from './scenery.ts';
const {
  uv,
  texture: sample,
  uniform,
  positionWorld,
  positionLocal,
  mix,
  color,
  vec2,
  vec3,
  sin,
  smoothstep
} = T.TSL;

// Build one closed rolling silhouette for each bank of cloud. The large
// lobes share a lower surface and a soft coloured bounce from the ocean.
function cumulus(variant: number, base: string, distant: boolean) {
  const rand = randomStream(217 * variant + 246);
  const p = [],
    tint = [],
    idx = [];
  const bubbles = Array.from({ length: 9 }, (_, j) => {
    const x = (j - 4) * 0.48;
    return [
      x,
      0.44 + rand() * 0.31 + (1 - Math.abs(x) / 2) * (0.42 + rand() * 0.83)
    ];
  });
  const n = distant ? 32 : 64,
    m = distant ? 10 : 18;
  const tintBase = new T.Color(base);
  const sunset = base === '#ffc2c2' || base === '#eaa3d0' || base === '#ffdfce';
  const low = tintBase
    .clone()
    .lerp(new T.Color(sunset ? '#a164be' : '#6caae5'), sunset ? 0.83 : 0.66);
  const high = new T.Color(sunset ? '#fff0c2' : '#ffffff');
  for (let i = 0; i <= n; i++) {
    const u = 0.5 - 0.5 * Math.cos((i / n) * Math.PI);
    const x =
      -1.92 - bubbles[0][1] + u * (3.84 + bubbles[0][1] + bubbles[8][1]);
    let h = 0;
    for (const [cx, r] of bubbles) {
      const q = r * r - (x - cx) ** 2;
      const t = Math.max(0.112 - Math.abs(q - h), 0);
      h = Math.max(h, q) + (t * t) / 0.66;
    }
    const top = i === 0 || i === n ? 0 : Math.sqrt(h) * 1.05,
      radius = Math.sin(Math.PI * u) ** 0.49;
    for (let k = 0; k <= m; k++) {
      const a = (k * tau) / m;
      const y = Math.cos(a),
        z = Math.sin(a);
      const f = top * (y * 0.67 + 0.33) + radius * (y * 0.14 - 0.1);
      p.push(x, f, z * (radius * 0.54 + top * 0.37));
      const light = Math.min(
        1,
        Math.max(
          0,
          0.27 +
            f * 0.46 +
            y * 0.13 -
            x * 0.048 +
            0.032 * Math.sin(x * 5 + variant) * z
        )
      );
      const col = low
        .clone()
        .lerp(tintBase, Math.min(1, light * 1.47))
        .lerp(high, light * light * 0.96);
      tint.push(...col.toArray());
      if (i && k) {
        const j = i * (m + 1) + k;
        idx.push(j - m - 2, j - m - 1, j, j - m - 2, j, j - 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  g.setIndex(idx);
  return g;
}
const mist = new T.MeshBasicMaterial({
  vertexColors: true,
  side: T.DoubleSide
});
export function cloud(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  c = '#fffaff',
  distant = false
) {
  const variant = Math.abs(Math.round(7 * x + z)) % 4;
  const cloud = mesh(
    g,
    geom('puff' + variant + c + distant, () => cumulus(variant, c, distant)),
    mist,
    x,
    y,
    z
  );
  cloud.scale.set(r, r * (0.75 + variant * 0.09), r);
  cloud.rotation.y = Math.sin(x + z) * 0.57;
  cloud.receiveShadow = false;
}
export function halo(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  r: number
) {
  const map = texture(256, 256, (ctx) => {
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 127);
    for (const [k, a] of [
      [0, 1],
      [0.14, 0.88],
      [0.26, 0.4],
      [0.5, 0.14],
      [1, 0]
    ])
      grad.addColorStop(k, 'rgba(255,193,84,' + a + ')');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  });
  const light = new T.Sprite(
    new T.SpriteMaterial({
      map,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false
    })
  );
  light.position.set(x, y, z);
  light.scale.setScalar(r * 11);
  g.add(light);
}

let ripples: T.Texture;
function patterns() {
  if (ripples) return ripples;
  const w = 512;
  const map = texture(w, w, (c) => {
    const data = c.createImageData(w, w);
    const rand = randomStream(576);
    const pts = Array.from({ length: 49 }, (_, i) => [
      (((i % 7) + rand() * 0.87) * w) / 7,
      ((Math.floor(i / 7) + rand() * 0.87) * w) / 7
    ]);
    for (let j = 0; j < w; j++)
      for (let i = 0; i < w; i++) {
        const x = (i * tau) / w,
          y = (j * tau) / w;
        const u =
            i +
            6 * Math.cos(y * 5) +
            3 * Math.sin(y * 13 + x * 4) +
            6 * Math.sin(y * 2 - x * 2),
          v = j + 8 * Math.sin(x * 5 + y * 2) + 2 * Math.cos(y * 17 - x * 8);
        let a = 1e6,
          b = a;
        for (const pt of pts) {
          const dx = Math.abs(pt[0] - u),
            dy = Math.abs(pt[1] - v);
          const d = Math.min(dx, w - dx) ** 2 + Math.min(dy, w - dy) ** 2;
          if (d < a) {
            b = a;
            a = d;
          } else if (d < b) b = d;
        }
        const k = 4 * (j * w + i);
        data.data[k] = Math.exp((Math.sqrt(a) - Math.sqrt(b)) * 0.32) * 255;
        data.data[k + 1] =
          127 +
          53 * Math.sin(x * 3 + y * 4) +
          35 * Math.cos(y * 8 - x * 3) +
          30 * Math.sin(y * 13 + x * 7);
        data.data[k + 2] =
          127 +
          62 * Math.cos(y * 11 + Math.sin(x * 4) * 2.2) +
          45 * Math.sin(y * 22 + x * 8) +
          19 * Math.cos(31 * y - 9 * x);
        data.data[k + 3] = 255;
      }
    c.putImageData(data, 0, 0);
  });
  map.colorSpace = T.NoColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 8;
  return (ripples = map);
}
export function tide(g: T.Object3D, Y: number, home: boolean, fine: boolean) {
  const clock = uniform(0);
  const mat = new T.MeshBasicNodeMaterial();
  const plane = new T.PlaneGeometry(240, 240, fine ? 180 : 32, fine ? 260 : 54);
  plane.rotateX(-Math.PI / 2);
  const flow = clock.mul(0.015);
  const st = uv().mul(home ? 41 : 26);
  const waves = sample(
    patterns(),
    st.mul(vec2(0.59, 0.76)).add(vec2(flow, flow.negate()))
  );
  const other = sample(
    patterns(),
    st.add(waves.gb.mul(0.055)).add(vec2(flow.negate(), flow))
  );
  const depth = home
    ? positionWorld.z.negate()
    : positionWorld.x.abs().mul(0.51).add(positionWorld.z.negate().mul(0.046));
  const tint = mix(
    color('#07dfdc'),
    color('#009cdf'),
    smoothstep(-2, 6, depth)
  );
  const deep = mix(tint, color('#0964c8'), smoothstep(3, 25, depth));
  const base = deep.mul(waves.g.mul(0.34).add(0.77));
  const refract = other.r.mul(waves.g.add(0.2)).add(waves.r.mul(0.42));
  const light = smoothstep(
    0.73,
    0.96,
    other.b.mul(0.62).add(waves.b.mul(0.38))
  );
  mat.colorNode = base
    .add(color('#57f7ff').mul(refract).mul(0.44))
    .add(vec3(light.pow(3).mul(0.92)));
  if (fine)
    mat.positionNode = positionLocal.add(
      vec3(
        0,
        sin(positionLocal.z.mul(1.56).add(clock.mul(1.42)))
          .mul(0.029)
          .add(sin(positionLocal.x.mul(2.1).sub(clock)).mul(0.018)),
        0
      )
    );
  const m = mesh(g, plane, mat, 0, Y, home ? 0 : -62);
  m.castShadow = m.receiveShadow = false;
  return (t: number) => {
    clock.value = t;
  };
}

let wakeMap: T.Texture;
export function wake(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d = w
) {
  if (!wakeMap)
    wakeMap = texture(512, 512, (c) => {
      const glow = c.createRadialGradient(256, 256, 0, 256, 256, 253);
      glow.addColorStop(0, '#024670cc');
      glow.addColorStop(0.54, '#04699398');
      glow.addColorStop(0.69, '#059baf50');
      glow.addColorStop(0.82, '#6dffff35');
      glow.addColorStop(1, '#80ffff00');
      c.fillStyle = glow;
      c.fillRect(0, 0, 512, 512);
      const rand = randomStream(812);
      for (let j = 0; j < 60; j++) {
        const t = rand() * tau,
          r = 158 + rand() * 69;
        c.beginPath();
        for (let k = 0; k < 28; k++) {
          const a = t + k * 0.017,
            u = r + Math.sin(a * 9 + j) * 4 + Math.sin(19 * a) * 2;
          c.lineTo(256 + Math.cos(a) * u, 256 + Math.sin(a) * u);
        }
        c.lineCap = 'round';
        c.lineWidth = 0.75 + rand() * 3.9;
        c.strokeStyle = j % 3 ? '#e3ffffac' : '#5affffb9';
        c.stroke();
      }
    });
  const mat = new T.MeshBasicMaterial({
    map: wakeMap,
    transparent: true,
    depthWrite: false
  });
  const m = mesh(
    g,
    geom('wake', () => new T.PlaneGeometry(3, 3)),
    mat,
    x,
    y + 0.049,
    z
  );
  m.scale.set(w, d, 1);
  m.rotation.x = -Math.PI / 2;
  return m;
}
