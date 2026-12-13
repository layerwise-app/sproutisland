import * as T from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { colors, tau, type Player } from './sim.ts';
export { T };
type Parent = T.Object3D;
type Paint = string | T.Material;
const shapes = new Map<string, T.BufferGeometry>(),
  paints = new Map<string, T.Material>();
export function geom(key: string, make: () => T.BufferGeometry) {
  if (!shapes.has(key)) {
    const g = make();
    g.userData.shared = true;
    shapes.set(key, g);
  }
  return shapes.get(key)!;
}
export function paint(c: Paint) {
  if (typeof c !== 'string') return c;
  if (!paints.has(c))
    paints.set(
      c,
      c.startsWith('!')
        ? new T.MeshBasicMaterial({ color: c.slice(1) })
        : new T.MeshStandardMaterial({ color: c, roughness: 0.74 })
    );
  return paints.get(c)!;
}
export function group(g: Parent, x = 0, y = 0, z = 0) {
  const a = new T.Group();
  a.position.set(x, y, z);
  g.add(a);
  return a;
}
export function mesh(
  g: Parent,
  geo: T.BufferGeometry,
  c: Paint,
  x: number,
  y: number,
  z: number
) {
  const a = new T.Mesh(geo, paint(c));
  a.position.set(x, y, z);
  a.castShadow = !(a.material instanceof T.MeshBasicMaterial);
  a.receiveShadow = a.castShadow;
  g.add(a);
  return a;
}
export function ball(
  g: Parent,
  c: Paint,
  x: number,
  y: number,
  z: number,
  a: number,
  b = a,
  d = a,
  n = 14
) {
  const m = mesh(
    g,
    geom('o' + n, () => new T.SphereGeometry(1, n, Math.round(n * 0.7))),
    c,
    x,
    y,
    z
  );
  m.scale.set(a, b, d);
  return m;
}
export function box(
  g: Parent,
  c: Paint,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  d: number,
  r = 0.08,
  n = 2
) {
  const m = mesh(
    g,
    geom('b' + [a, b, d, r, n], () => new RoundedBoxGeometry(a, b, d, n, r)),
    c,
    x,
    y,
    z
  );
  return m;
}
export function cyl(
  g: Parent,
  c: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  top = r,
  n = 28
) {
  const m = mesh(
    g,
    geom('c' + [top / r, n], () => new T.CylinderGeometry(top / r, 1, 1, n)),
    c,
    x,
    y,
    z
  );
  m.scale.set(r, h, r);
  return m;
}
export function ring(
  g: Parent,
  c: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
  t: number
) {
  const a = mesh(
    g,
    geom('r' + [r, t], () => new T.TorusGeometry(r, t, 8, 48)),
    c,
    x,
    y,
    z
  );
  a.rotation.x = Math.PI / 2;
  return a;
}
export function rod(
  g: Parent,
  c: Paint,
  x: number,
  y: number,
  z: number,
  u: number,
  v: number,
  w: number,
  r: number
) {
  const axis = new T.Vector3(u - x, v - y, w - z);
  const m = cyl(
    g,
    c,
    (x + u) / 2,
    (y + v) / 2,
    (z + w) / 2,
    r,
    axis.length(),
    r,
    10
  );
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
  return m;
}
export function texture(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void
) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d')!);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function blob(
  g: Parent,
  x: number,
  y: number,
  z: number,
  r: number,
  b = r,
  opacity = 0.44
) {
  if (!paints.has('shadow'))
    paints.set(
      'shadow',
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        map: texture(128, 128, (c) => {
          const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
          grad.addColorStop(0, '#45210aff');
          grad.addColorStop(0.48, '#46250cd9');
          grad.addColorStop(1, '#52370900');
          c.fillStyle = grad;
          c.fillRect(0, 0, 128, 128);
        })
      })
    );
  const mat = paints.get('shadow')!.clone();
  mat.opacity = opacity;
  const m = mesh(
    g,
    geom('flat', () => new T.PlaneGeometry(2, 2)),
    mat,
    x,
    y,
    z
  );
  m.scale.set(r, b, 1);
  m.rotation.x = -Math.PI / 2;
  return m;
}
export function batch(g: Parent, shadow = true) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert();
  const groups = new Map<string, T.Mesh[]>();
  g.traverse((a) => {
    if (a instanceof T.Mesh && !a.material.transparent) {
      const key = a.geometry.uuid + a.material.uuid;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(a);
    }
  });
  for (const list of groups.values()) {
    const f = list[0];
    if (list.length === 1) {
      f.castShadow &&= shadow;
      continue;
    }
    const inst = new T.InstancedMesh(f.geometry, f.material, list.length);
    inst.castShadow = shadow && f.castShadow;
    inst.receiveShadow = f.receiveShadow;
    list.forEach((m, i) => {
      inst.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inv, m.matrixWorld));
      m.removeFromParent();
    });
    g.add(inst);
  }
}
export function flower(
  g: Parent,
  x: number,
  y: number,
  z: number,
  r: number,
  c = '#fffcec'
) {
  const f = group(g, x, y, z);
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5;
    ball(
      f,
      c,
      Math.sin(a) * r,
      Math.cos(a) * r,
      0,
      r * 0.62,
      r * 0.87,
      r * 0.44,
      10
    ).rotation.z = -a;
  }
  ball(f, '#ffb609', 0, 0, r * 0.33, r * 0.68, r * 0.68, r * 0.46);
  return f;
}
// Project a gridded cube onto a soft, slightly inflated superellipsoid.
// Analytic normals stay smooth over the six UV seams, including at silhouette.
function gumdrop(hero: boolean) {
  const n = hero ? 34 : 12;
  const g = new T.BoxGeometry(2, 2, 2, n, n, n);
  const { position: p, normal: v } = g.attributes;
  const tint = [];
  const power = 5.35;
  const f = (x: number) => 0.1 * x * x + 0.9 * Math.abs(x) ** power;
  const slope = (x: number) =>
    0.2 * x + 0.9 * power * Math.sign(x) * Math.abs(x) ** (power - 1);
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      y = p.getY(j),
      z = p.getZ(j);
    let lo = 0,
      hi = 1;
    for (let k = 0; k < 15; k++) {
      const mid = (lo + hi) / 2;
      if (f(x * mid) + f(y * mid) + f(z * mid) < 1) lo = mid;
      else hi = mid;
    }
    const u = x * hi,
      b = y * hi,
      d = z * hi;
    p.setXYZ(j, u * 0.5, b * 0.47, d * 0.441);
    const normal = new T.Vector3(
      slope(u) / 0.5,
      slope(b) / 0.47,
      slope(d) / 0.441
    ).normalize();
    v.setXYZ(j, normal.x, normal.y, normal.z);
    const shade =
      0.992 -
      0.13 * Math.max(0, -b) ** 2 -
      0.31 * Math.exp(-17 * (u * u + d * d)) * Math.max(b, 0) -
      0.13 * Math.exp(-6 * (d * d + (b + 0.22) ** 2)) * Math.abs(u);
    tint.push(shade, shade, shade);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  return g;
}
function seedLeaf(k: number, n: number) {
  const g = new T.SphereGeometry(1, n, Math.ceil(n * 0.7)),
    p = g.attributes.position;
  const tint = [];
  for (let i = 0; i < p.count; i++) {
    const a = k * p.getX(i),
      b = p.getY(i),
      d = p.getZ(i);
    p.setXYZ(
      i,
      p.getX(i),
      b * (0.97 + 0.23 * a) + 0.065 * (1 - a * a),
      d * (0.97 + 0.21 * a) - a * a * 0.28
    );
    const light = 0.89 + 0.14 * a + 0.17 * b;
    tint.push(light, light, light);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  g.computeVertexNormals();
  return g;
}
const toys = colors.map((c, i) =>
  [
    c,
    [
      '#39a831',
      '#e54122',
      '#ffaf12',
      '#09b899',
      '#208ee8',
      '#a65de3',
      '#c51460',
      '#db5e00',
      '#a1bdd1',
      '#1a2cbf',
      '#0ba963',
      '#ff5551',
      '#592aa5',
      '#784525',
      '#068bad',
      '#7684ae'
    ][i],
    [
      '#287b20',
      '#b32b12',
      '#e87904',
      '#0a7c63',
      '#1b5bb0',
      '#7233a0',
      '#910c4c',
      '#9b470f',
      '#536d89',
      '#162495',
      '#155334',
      '#831525',
      '#391973',
      '#472617',
      '#005c83',
      '#1f2e4d'
    ][i]
  ].map(
    (color, k) =>
      new T.MeshStandardMaterial({
        color,
        roughness: k === 1 ? 0.54 : 0.65,
        vertexColors: true
      })
  )
);
function tintedOrb(g: Parent, n: number) {
  return mesh(
    g,
    geom('candy' + n, () => {
      const geo = new T.SphereGeometry(1, n, Math.ceil(n * 0.7));
      const p = geo.attributes.position,
        tint = [];
      for (let j = 0; j < p.count; j++) {
        const c = 0.9 - 0.17 * p.getY(j);
        tint.push(c, c, c);
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
      return geo;
    }),
    toys[0][0],
    0,
    0,
    0
  );
}
const pupil = new T.MeshStandardMaterial({ color: '#201a29', roughness: 0.37 });

export function sprout(g: Parent, hero = false) {
  const root = group(g),
    body = group(root, 0, 0.64),
    head = group(body, 0, 0.44),
    parts: T.Mesh[] = [],
    greens: T.Mesh[] = [],
    feet: T.Mesh[] = [],
    arms: T.Mesh[] = [],
    leaves: T.Mesh[] = [];
  const n = hero ? 48 : 24;
  const eyes: T.Mesh[] = [];
  const main = mesh(
    body,
    geom('gum' + hero, () => gumdrop(hero)),
    toys[0][0],
    0,
    0,
    0
  );
  parts.push(main);
  const stem = tintedOrb(head, n);
  stem.position.set(0, 0.082, -0.016);
  stem.scale.set(0.079, 0.179, 0.075);
  greens.push(stem);
  for (const k of [-1, 1]) {
    const eye = ball(
      body,
      pupil,
      k * 0.224,
      0.077,
      0.434,
      0.039,
      0.067,
      0.024,
      n
    );
    eye.rotation.y = k * 0.107;
    eye.castShadow = false;
    eyes.push(eye);
    const leaf = mesh(
      head,
      geom('seedleaf' + k + '-' + n, () => seedLeaf(k, n)),
      toys[0][1],
      k * 0.274,
      0.282,
      0
    );
    leaf.scale.set(0.318, 0.205, 0.142);
    leaves.push(leaf);
    greens.push(leaf);
    const arm = tintedOrb(body, n);
    arm.position.set(k * 0.548, -0.106, 0);
    arm.scale.set(0.108, 0.184, 0.116);
    parts.push(arm);
    arms.push(arm);
    const foot = tintedOrb(body, n);
    foot.position.set(k * 0.25, -0.531, 0.027);
    foot.scale.set(0.149, 0.126, 0.189);
    feet.push(foot);
  }
  const bloom = flower(head, 0, 0.61, 0.026, 0.136, '#fff7ec');
  const col = toys;
  let last = -1,
    yaw = 0,
    lean = 0,
    rot = 0;
  function animate(
    p: Player,
    t: number,
    dt: number,
    angle?: number,
    win = false,
    wind = 0
  ) {
    if (last !== p.color) {
      last = p.color;
      const m = col[last];
      parts.forEach((a) => (a.material = m[0]));
      greens.forEach((a) => (a.material = m[1]));
      feet.forEach((a) => (a.material = m[2]));
    }
    bloom.visible = win;
    const blink = (t + Math.abs(p.id) * 0.892) % 4.7;
    for (const eye of eyes)
      eye.scale.y =
        0.067 * (1 - 0.91 * Math.exp(-(((blink - 2.4) / 0.068) ** 2)));
    const moving = Math.min(1, Math.hypot(p.vx, p.vs) / 7),
      air = p.ground < 0,
      run = air ? 0 : moving,
      cycle = t * 17 + p.id,
      wave = Math.sin(cycle) * run;
    const flop = !!(p.slide || p.used),
      stretch = flop
        ? -0.08
        : p.land > 0
          ? -0.16 * Math.sin(p.land * 18)
          : air
            ? 0.09
            : 0.016 * Math.sin(t * 3);
    const target = angle ?? Math.PI - p.face;
    yaw +=
      Math.atan2(Math.sin(target - yaw), Math.cos(target - yaw)) *
      (1 - Math.exp(-22 * dt));
    root.rotation.y = angle ?? yaw;
    body.position.y =
      (p.slide ? 0.46 : 0.64) +
      stretch * 0.4 +
      0.072 * Math.abs(wave) +
      (win ? Math.abs(Math.sin(t * 4)) * 0.35 : 0);
    body.scale.set(1 - stretch * 0.56, 1 + stretch, 1 - stretch * 0.56);
    lean += ((flop ? 1.42 : 0.14 * run) - lean) * (1 - Math.exp(-24 * dt));
    body.rotation.x = lean + (p.stun ? (tau * p.stun) / 0.46 : 0);
    body.rotation.z = wave * 0.115 + Math.sin(t * 2) * 0.024;
    rot = p.flying
      ? rot + dt * 27
      : rot +
        Math.atan2(-Math.sin(rot), Math.cos(rot)) * (1 - Math.exp(-20 * dt));
    head.rotation.y = rot;
    head.rotation.z =
      Math.sin(cycle - 0.9) * run * 0.105 + 0.046 * Math.sin(t * 3) + wind;
    for (let j = 0; j < 2; j++) {
      const k = j * 2 - 1;
      leaves[j].rotation.z =
        k *
        (p.flying
          ? 0.06
          : 0.423 +
            Math.sin(t * 3.4) * 0.039 -
            0.45 * stretch +
            0.072 * run * Math.sin(cycle - 1.2));
      leaves[j].rotation.x =
        -0.15 + 0.12 * Math.sin(t * 2.9 + j * 0.8) + run * wave * 0.19;
      feet[j].position.z = 0.035 + k * (wave * 0.27 + (air ? 0.15 : 0));
      feet[j].position.y = -0.531 + Math.max(0, k * wave * 0.185);
      feet[j].rotation.x = k * wave * 0.95;
      arms[j].rotation.z =
        k * (flop || air ? 1.78 : 0.81 + run * 0.66 + 0.07 * Math.sin(t * 3));
      arms[j].position.y = air ? 0.014 : -0.1 + 0.085 * run;
      arms[j].position.z = -k * wave * 0.225;
    }
  }
  return { root, animate };
}
