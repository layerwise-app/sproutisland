import {
  T,
  blob,
  box,
  cyl,
  group,
  mesh,
  paint,
  ring,
  rod,
  sprout,
  texture
} from './art.ts';
import { cloud } from './atmosphere.ts';
import { player, tau, type World } from './sim.ts';

const places = [
  { x: 0, height: 1.7, color: '#ffb511', trim: '#fff384', shade: '#c66706' },
  {
    x: -1.87,
    height: 1.24,
    color: '#a6c4e4',
    trim: '#f4fbff',
    shade: '#466e9e'
  },
  { x: 1.87, height: 0.92, color: '#e67a40', trim: '#ffc48a', shade: '#a23e20' }
];

function medal(body: T.Group, { color, trim, shade }: (typeof places)[number]) {
  for (const k of [-1, 1]) {
    rod(body, '#e52658', k * 0.43, 0.02, 0.28, k * 0.28, -0.085, 0.45, 0.037);
    rod(body, '#e52658', k * 0.28, -0.085, 0.45, 0, -0.25, 0.48, 0.037);
  }
  const coin = group(body, 0, -0.26, 0.48);
  cyl(coin, shade, 0, 0, 0, 0.188, 0.06).rotation.x = Math.PI / 2;
  cyl(coin, color, 0, 0, 0.032, 0.17, 0.016).rotation.x = Math.PI / 2;
  ring(coin, trim, 0, 0, 0.04, 0.17, 0.016).rotation.x = 0;
  const star = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10,
      r = i % 2 ? 0.057 : 0.124;
    const x = -Math.sin(a) * r,
      y = Math.cos(a) * r;
    if (!i) star.moveTo(x, y);
    else star.lineTo(x, y);
  }
  mesh(coin, new T.ShapeGeometry(star), '!' + trim, 0, 0, 0.046);
}

export function podium(
  stage: T.Group,
  camera: T.PerspectiveCamera,
  w: World,
  hud: HTMLElement
) {
  // Fit all three steps in portrait and reserve space for the title and replay controls.
  const span = Math.max(8.48, 7.2 / camera.aspect);
  camera.fov = T.MathUtils.radToDeg(2 * Math.atan(span / 21));
  camera.position.set(0, 3.86, 10.3);
  camera.lookAt(0, 1.74, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

  const base = group(stage);
  base.scale.z = 0.56;
  cyl(base, '#2c91ce', 0, -0.25, 0, 3.32, 0.38, 3.42, 72);
  cyl(base, '#ecffff', 0, -0.055, 0, 3.43, 0.11, 3.43, 72);
  ring(base, '#83f8ff', 0, -0.11, 0, 3.39, 0.067);
  ring(base, '#ffcd39', 0, -0.38, 0, 3.31, 0.044);

  const winners = w.order.map((id, index) => {
    const p = w.people.find((p) => p.id === id)!;
    const place = places[index];
    const { x, height, color, trim, shade } = place;
    const step = group(stage, x);
    box(step, color, 0, height / 2, 0, 1.82, height - 0.16, 1.55, 0.1);
    box(step, trim, 0, height - 0.09, 0, 1.86, 0.18, 1.6, 0.085);
    box(step, shade, 0, 0.08, 0, 1.83, 0.16, 1.56);
    const number = new T.Sprite(
      new T.SpriteMaterial({
        map: texture(192, 192, (c) => {
          c.font = '1000 156px "Lilita One", system-ui';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.lineJoin = 'round';
          c.lineWidth = 16;
          c.strokeStyle = shade;
          c.fillStyle = '#fffdf3';
          c.strokeText(String(index + 1), 96, 103);
          c.fillText(String(index + 1), 96, 97);
        })
      })
    );
    number.position.set(0, height / 2, 0.92);
    number.scale.setScalar(index === 0 ? 1.18 : 0.79);
    step.add(number);
    blob(step, 0, height + 0.009, 0, 0.69, 0.5);
    const model = sprout(step, true);
    model.root.position.y = height;
    medal(model.body, place);
    const label = new T.Vector3(x, height + (index ? 1.87 : 2.19), 0).project(
      camera
    );
    hud.style.setProperty('--place-x-' + index, (1 + label.x) * 50 + '%');
    hud.style.setProperty('--place-y-' + index, (1 - label.y) * 50 + '%');
    const pose = player(id, p.name, p.color, p.bot);
    return (t: number, dt: number) =>
      model.animate(pose, t, dt, -x * 0.11, index === 0);
  });

  for (let i = 0; i < 18; i++) {
    const x = ((i % 9) - 4) * 4;
    cloud(
      stage,
      x,
      i < 9 ? -3 + Math.sin(i * 4) : -6,
      i < 9 ? -8 : -3,
      2.8,
      '#fff6fa'
    );
  }
  const palette = ['#ffdf28', '#ff5791', '#66fff4', '#ffffff', '#9956ff'];
  const confetti = new T.InstancedMesh(
    new T.BoxGeometry(0.088, 0.21, 0.016),
    paint('!#ffffff'),
    90
  );
  const piece = new T.Object3D();
  for (let i = 0; i < confetti.count; i++) {
    confetti.setColorAt(i, new T.Color(palette[i % palette.length]));
  }
  stage.add(confetti);
  return (t: number, dt: number) => {
    winners.forEach((animate) => animate(t, dt));
    for (let i = 0; i < confetti.count; i++) {
      piece.position.set(
        ((i * 7.63) % 16) - 8 + Math.sin(t * 2 + i) * 0.4,
        8 - ((i * 4.63 + t * (1.2 + (i % 4) * 0.29)) % 13),
        -1.6 - (i % 5)
      );
      piece.rotation.set(t * 2 + i, t + i * 3, t * 3 + i);
      piece.updateMatrix();
      confetti.setMatrixAt(i, piece.matrix);
    }
    confetti.instanceMatrix.needsUpdate = true;
  };
}
