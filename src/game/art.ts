import * as T from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { colors, tau, type Player } from './sim.ts';
export { T };
type Parent = T.Object3D;
type Paint = string | T.Material;
const shapes = new Map<string, T.BufferGeometry>(),
  paints = new Map<string, T.Material>();
export function geom(key: string, make: () => T.BufferGeometry) {
  if (!shapes.has(key)) shapes.set(key, make());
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
export function sprout(g: Parent, hero = false) {
  const root = group(g),
    body = group(root, 0, 0.64),
    head = group(body, 0, 0.44),
    parts: T.Mesh[] = [],
    greens: T.Mesh[] = [],
    feet: T.Mesh[] = [],
    arms: T.Mesh[] = [],
    leaves: T.Mesh[] = [];
  const n = hero ? 48 : 16;
  const main = box(
    body,
    colors[0],
    0,
    0,
    0,
    1,
    0.94,
    0.868,
    0.224,
    hero ? 7 : 3
  );
  parts.push(main);
  greens.push(cyl(head, '#3da330', 0, 0.082, -0.016, 0.073, 0.19));
  for (const k of [-1, 1]) {
    ball(
      body,
      '#201924',
      k * 0.224,
      0.078,
      0.433,
      0.041,
      0.07,
      0.022,
      n
    ).castShadow = false;
    const leaf = ball(
      head,
      '#3da330',
      k * 0.293,
      0.305,
      0,
      0.33,
      0.199,
      0.117,
      n
    );
    leaf.rotation.z = k * 0.43;
    leaves.push(leaf);
    greens.push(leaf);
    const arm = ball(
      body,
      colors[0],
      k * 0.54,
      -0.105,
      0,
      0.114,
      0.198,
      0.124,
      n
    );
    parts.push(arm);
    arms.push(arm);
    const foot = ball(
      body,
      '#266c22',
      k * 0.25,
      -0.531,
      0.027,
      0.146,
      0.127,
      0.181,
      n
    );
    feet.push(foot);
  }
  const bloom = flower(head, 0, 0.61, 0.026, 0.136, '#fff7ec');
  const col = colors.map((c, i) =>
    [
      c,
      ['#329a2c', '#d93622', '#f9940b', '#04a68a', '#1c81dc', '#8c50d2'][i],
      ['#247420', '#a83218', '#d97504', '#0c7669', '#16519e', '#633893'][i]
    ].map(paint)
  );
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
        k * (p.flying ? 0.06 : 0.42 + Math.sin(t * 3.4) * 0.048);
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
