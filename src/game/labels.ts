import { T } from './art.ts';
import { runnerName } from './names.ts';
import { colors, type Player } from './sim.ts';

type Rect = { x: number; y: number; half: number };
export function nameplates(parent: HTMLElement) {
  const labels = new Map<number, HTMLSpanElement>();
  const point = new T.Vector3();
  const ctx = document.createElement('canvas').getContext('2d')!;
  ctx.font = 'bold 13px system-ui';
  const widths = new Map<string, number>();
  function width(text: string) {
    if (!widths.has(text))
      widths.set(text, Math.ceil(ctx.measureText(text).width));
    return widths.get(text)!;
  }
  return {
    clear() {
      labels.clear();
      widths.clear();
      parent.replaceChildren();
    },
    draw(
      players: Player[],
      actors: Map<number, { root: T.Object3D }>,
      watch: Player,
      en: boolean,
      camera: T.Camera,
      w: number,
      h: number,
      meter: boolean,
      pin: Rect
    ) {
      const occupied = [pin];
      const foot = point
        .copy(actors.get(watch.id)!.root.position)
        .project(camera);
      const footY = (1 - foot.y) * h * 0.5;
      const bodyHalf = Math.max(28, (footY - pin.y) * 0.36);
      const top =
        h * 0.034 + (w < 600 ? 40 : Math.min(60, Math.max(48, w * 0.04)));
      const shown = new Set<number>();
      // Give other human players priority at a crowded start.
      for (const p of players) {
        const actor = actors.get(p.id)?.root;
        if (!actor?.visible || p.id === watch.id || p.out || p.respawn)
          continue;
        point.copy(actor.position);
        point.y += 1.92;
        point.project(camera);
        if (
          point.z >= 1 ||
          point.z < 0 ||
          Math.abs(point.x) > 1 ||
          Math.abs(point.y) > 1
        )
          continue;
        const name = runnerName(p, en);
        const size = w < 700 ? 11 : 13;
        const half = Math.ceil((width(name) * size) / 26) + 18;
        const x = Math.min(w - half, Math.max(half, (1 + point.x) * w * 0.5));
        let y = Math.round((1 - point.y) * h * 0.5) - 14;
        if (
          Math.abs(x - pin.x) < half + bodyHalf &&
          y > pin.y &&
          y < footY + 14
        )
          y = Math.round(pin.y) - 36;
        const floor =
          top +
          (meter && Math.abs(x - w / 2) < half + Math.max(100, w * 0.1)
            ? 62
            : 8);
        if (y < floor) {
          if (floor - y > 42) continue;
          y = Math.ceil(floor);
        }
        let offset = 0;
        while (
          offset <= 72 &&
          occupied.some(
            (b) =>
              Math.abs(x - b.x) < half + b.half + 2 &&
              Math.abs(y - offset - b.y) < (b === pin ? 33 : 24)
          )
        )
          offset += 24;
        if (offset > 72 || y - offset < floor || y > h - 24) continue;
        occupied.push({ x, y: y - offset, half });
        shown.add(p.id);
        let el = labels.get(p.id);
        if (!el) {
          el = document.createElement('span');
          el.dataset.runner = String(p.id);
          el.style.fontSize = size + 'px';
          el.style.width = half * 2 + 'px';
          el.style.height = '22px';
          const dot = document.createElement('i');
          dot.style.background = colors[p.color];
          el.appendChild(dot);
          el.appendChild(document.createTextNode(name));
          parent.appendChild(el);
          labels.set(p.id, el);
        }
        el.style.transform =
          'translate3d(' +
          Math.round(x - half) +
          'px,' +
          (y - offset - 11) +
          'px,0)';
        el.style.opacity = point.z > 0.998 ? '0.77' : '1';
      }
      for (const [id, el] of labels)
        if (el.hidden === shown.has(id)) el.hidden = !el.hidden;
    }
  };
}
