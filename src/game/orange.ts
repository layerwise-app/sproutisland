import { T, mesh, ball, group, geom, texture, rod } from './art.ts';
import { rng } from './island.ts';
import { tau } from './sim.ts';

// Pores follow the skin as the fruit rolls. Both maps share the same
// sampling pattern, so the oil glands catch highlights around their rims.
let skin: T.MeshStandardMaterial | undefined;
function peel() {
  if (skin) return skin;
  const rand = rng(47);
  const pores = Array.from({ length: 13600 }, () => [
    rand() * 1024,
    rand() * 512,
    0.55 + rand() * 2,
    rand()
  ]);
  function map(height: boolean) {
    const m = texture(1024, 512, (c) => {
      c.fillStyle = height ? '#b9b9b9' : '#ff8b08';
      c.fillRect(0, 0, 1024, 512);
      for (const [x, y, r, v] of pores) {
        const a = c.createRadialGradient(x, y, 0, x, y, r * 1.6);
        a.addColorStop(
          0,
          height ? '#242424' : v > 0.3 ? '#d74b0059' : '#ffe74b8c'
        );
        a.addColorStop(0.49, height ? '#a8a8a8' : '#ff700633');
        a.addColorStop(0.83, height ? '#e5e5e5' : '#ffdf5318');
        a.addColorStop(1, height ? '#b9b9b9' : '#ffdf5300');
        c.fillStyle = a;
        c.fillRect(x - 5, y - 5, 10, 10);
      }
    });
    m.wrapS = T.RepeatWrapping;
    if (height) m.colorSpace = T.NoColorSpace;
    return m;
  }
  return (skin = new T.MeshStandardMaterial({
    map: map(false),
    bumpMap: map(true),
    bumpScale: 0.017,
    roughness: 0.53,
    vertexColors: true
  }));
}
function citrus() {
  const g = new T.SphereGeometry(1, 80, 56),
    pos = g.attributes.position;
  const hue = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i),
      a = Math.atan2(z, x);
    const r = Math.hypot(x, z),
      d = Math.exp(-r * r * 28);
    const lobe =
      Math.cos(10 * a + r * 0.55) * (0.005 + 0.027 * Math.pow(y, 6)) * r;
    const w = 1.335 + lobe + 0.006 * Math.sin(3 * a) * r;
    pos.setXYZ(i, x * w, y * (1.245 - 0.152 * d + lobe), z * w);
    hue.push(
      ...new T.Color('#ffffff')
        .lerp(new T.Color('#bc4a0b'), d * 0.86 + 0.09 * (1 - y))
        .toArray()
    );
  }
  g.setAttribute('color', new T.Float32BufferAttribute(hue, 3));
  g.computeVertexNormals();
  return g;
}
function leafPoint(t: number, v: number) {
  const width = 0.316 * Math.sin(Math.PI * t) ** 0.79;
  return new T.Vector3(
    1.15 * t,
    0.29 * Math.sin(t * 2.6) +
      0.087 * Math.sin(t * Math.PI) -
      width * Math.abs(v) * 0.49 +
      0.061 * t,
    v * width + 0.116 * t * t
  );
}
function leafGeometry() {
  const points = [],
    idx = [];
  for (let i = 0; i <= 24; i++) {
    for (let j = 0; j <= 8; j++) {
      points.push(...leafPoint(i / 24, j / 4 - 1).toArray());
      if (i && j) {
        const a = i * 9 + j;
        idx.push(a - 10, a - 9, a, a - 10, a, a - 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const leafPaint = new T.MeshStandardMaterial({
  color: '#4d9e0d',
  roughness: 0.48,
  side: T.DoubleSide
});
export function orange(root: T.Object3D) {
  const a = group(root);
  mesh(a, geom('tangerine', citrus), peel(), 0, 0, 0);
  ball(a, '#c25608', 0, -1.109, 0, 0.084, 0.03, 0.084);
  const stem = group(a, 0, 1.116);
  rod(stem, '#806023', 0, -0.05, 0, 0.066, 0.25, 0, 0.059);
  for (let i = 0; i < 6; i++) {
    const start = group(stem);
    start.rotation.y = (i * tau) / 6;
    ball(start, '#407b0f', 0.122, 0.038, 0, 0.165, 0.049, 0.058).rotation.z =
      0.31;
  }
  for (const k of [-1, 1]) {
    const leaf = group(stem, 0.044, 0.167, 0);
    leaf.rotation.y = k === 1 ? 0.21 : Math.PI + 0.49;
    leaf.rotation.x = k * 0.53;
    leaf.rotation.z = k === 1 ? -0.1 : 0.48;
    if (k < 0) leaf.scale.setScalar(0.72);
    mesh(leaf, geom('orange-leaf', leafGeometry), leafPaint, 0, 0, 0);
    const vein = geom(
      'vein',
      () =>
        new T.TubeGeometry(
          new T.CatmullRomCurve3(
            Array.from({ length: 10 }, (_, i) => leafPoint(i / 11, 0))
          ),
          16,
          0.012,
          6
        )
    );
    mesh(leaf, vein, '#95cf35', 0, 0.007, 0);
  }
  return a;
}
