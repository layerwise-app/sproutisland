import { C, idle, tick, type Input, type World } from './sim.ts';

// Reconcile once per authoritative snapshot. Between packets only integrate
// new inputs, including while a finish is awaiting confirmation.
export function prediction(id: number) {
  let source: World | undefined,
    state: World | undefined,
    lastSeq = 0,
    count = 0;
  const directions = new Map<number, Input>();
  return (w: World, pending: Input[], watchingFor: number) => {
    const steps = pending.length || Math.round(watchingFor / C.dt);
    if (w.phase !== 'run' || !steps) {
      state = undefined;
      return w;
    }
    const head = pending[0]?.seq ?? 0;
    // The wire window slides after 32 samples. A delayed reply mustn't
    // restart from the same server time each time an old sample falls off.
    const tail = pending.at(-1)?.seq ?? 0;
    const continuous = head
      ? lastSeq >= head - 1 && lastSeq <= tail && lastSeq !== 0
      : lastSeq === 0 && steps >= count;
    if (!state || source !== w || !continuous) {
      state = {
        ...w,
        people: w.people.map((p) => ({ ...p })),
        order: w.order.slice(),
        pads: w.pads.slice(),
        dropped: w.dropped.slice()
      };
      source = w;
      lastSeq = head ? head - 1 : 0;
      count = 0;
      directions.clear();
      for (const p of w.people)
        if (!p.bot && p.id !== id)
          directions.set(p.id, {
            ...idle(),
            x: p.vx / C.speed,
            s: p.vs / C.speed
          });
    }
    if (head) count = lastSeq - head + 1;
    while (count < steps) {
      if (pending[count]) directions.set(id, { ...pending[count] });
      tick(state, directions, true);
      count++;
    }
    lastSeq = tail;
    return state;
  };
}
