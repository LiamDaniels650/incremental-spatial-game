import { offlineCapHours } from '../systems/research';
import { checkProgress } from '../systems/progress';
import { tick } from './tick';
import type { GameState } from './types';

export function offlineCapSeconds(s: GameState): number {
  return offlineCapHours(s) * 3600;
}

export function simulateOffline(s: GameState, seconds: number): GameState {
  const total = Math.min(Math.max(0, seconds), offlineCapSeconds(s));
  if (total <= 0) return s;
  const step = Math.max(10, total / 2000);
  let next = s;
  let left = total;
  while (left > 1e-9) {
    const dt = Math.min(step, left);
    next = tick(next, dt, { online: false, progress: false });
    left -= dt;
  }
  next = { ...next, stats: { ...next.stats, longestOffline: Math.max(next.stats.longestOffline, total) } };
  return checkProgress(next, { offlineSeconds: total });
}
