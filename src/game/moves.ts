import { clamp } from './sim.ts';

// Catch up after bursty delivery without accelerating physics. Keep the
// ticks due in this update and ~100ms of jitter tolerance. A button-down
// edge always gets its own tick, even inside the excess movement history.
export function readMove(
  item: { seq: number; moves: number[][] },
  applied: number,
  due: number
) {
  const first = item.seq - item.moves.length + 1;
  let seq = Math.max(first, applied + 1);
  const oldest = item.seq - due - 2;
  while (seq < oldest && !(item.moves[seq - first][2] & 6)) seq++;
  const move = item.moves[seq - first];
  if (!move) return;
  const [x, s, buttons] = move;
  return {
    x: clamp(x / 1000, -1, 1),
    s: clamp(s / 1000, -1, 1),
    g: !!(buttons & 1),
    j: !!(buttons & 2),
    d: !!(buttons & 4),
    seq
  };
}
