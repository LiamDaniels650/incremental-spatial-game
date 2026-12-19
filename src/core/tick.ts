import { applyProduction } from '../systems/production';
import { tickEvents } from '../systems/events';
import { checkProgress } from '../systems/progress';
import type { GameState } from './types';

export function tick(s: GameState, dt: number, opts: { online: boolean; progress?: boolean }): GameState {
  if (!(dt > 0)) return s;
  let next = applyProduction(s, dt);
  const clock = next.clock + dt;
  const effects = next.effects.filter(e => e.endsAt > clock);
  next = {
    ...next,
    clock,
    effects: effects.length === next.effects.length ? next.effects : effects,
    stats: opts.online
      ? { ...next.stats, activeTime: next.stats.activeTime + dt }
      : { ...next.stats, offlineTime: next.stats.offlineTime + dt },
  };
  if (opts.online) next = tickEvents(next, dt);
  return opts.progress === false ? next : checkProgress(next);
}
