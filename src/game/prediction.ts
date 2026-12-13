import { C, idle, tick, type Input, type World } from './sim.ts';

// Reconcile once per authoritative snapshot. Between packets only integrate
// new inputs, including while a finish is awaiting confirmation.
export function prediction(id: number) {
  let source: World | undefined,
    state: World | undefined,
    first = 0,
    count = 0;
  const directions = new Map<number, Input>();
  return (w: World, pending: Input[], watchingFor: number) => {
    const steps = pending.length || Math.round(watchingFor / C.dt);
    if (w.phase !== 'run' || !steps) {
      state = undefined;
      return w;
    }
    const head = pending[0]?.seq ?? 0;
    if (!state || source !== w || head !== first || steps < count) {
      state = {
        ...w,
        people: w.people.map((p) => ({ ...p })),
        order: w.order.slice(),
        pads: w.pads.slice(),
        dropped: w.dropped.slice()
      };
      source = w;
      first = head;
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
    while (count < steps) {
      if (pending[count]) directions.set(id, { ...pending[count] });
      tick(state, directions, true);
      count++;
    }
    return state;
  };
}
