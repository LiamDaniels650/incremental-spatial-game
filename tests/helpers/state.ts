import { newGame } from '../../src/core/state';
import type { GameState } from '../../src/core/types';

type DeepPartial<T> = { [K in keyof T]?: T[K] extends (infer U)[] ? U[] : T[K] extends object ? DeepPartial<T[K]> : T[K] };

function merge<T>(base: T, patch: DeepPartial<T> | undefined): T {
  if (!patch) return base;
  const out = { ...base } as Record<string, unknown>;
  for (const [k, v] of Object.entries(patch)) {
    const b = (base as Record<string, unknown>)[k];
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && b && typeof b === 'object' && !Array.isArray(b) ? merge(b, v as never) : v;
  }
  return out as T;
}

/** Partie de test : objectifs désactivés par défaut (objectiveIndex 999). */
export function game(patch?: DeepPartial<GameState>): GameState {
  return merge({ ...newGame(1), objectiveIndex: 999 }, patch);
}
