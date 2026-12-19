import { D } from '../../src/core/decimal';
import { newGame } from '../../src/core/state';
import type { GameState, ModuleId, ResourceId } from '../../src/core/types';

/** Partie de test (objectifs désactivés sauf `objectiveIndex`) : grille `size`, modules placés par index, ressources et recherches données. */
export function game(opts: {
  size?: number; bays?: Record<number, readonly [ModuleId, number]>; res?: Partial<Record<ResourceId, number | string>>;
  research?: string[]; refoundations?: number; upgrades?: Record<string, number>; objectiveIndex?: number;
} = {}): GameState {
  const s = newGame(0, 1);
  const size = opts.size ?? 3;
  const bays: GameState['grid']['bays'] = new Array(size * size).fill(null);
  for (const [i, [m, l]] of Object.entries(opts.bays ?? {})) bays[Number(i)] = { module: m, level: l, disabledUntil: 0 };
  const resources = { ...s.resources };
  for (const [k, v] of Object.entries(opts.res ?? {})) resources[k as ResourceId] = D(v!);
  return {
    ...s, grid: { size, bays }, resources, research: opts.research ?? [],
    // objectifs neutralisés par défaut pour que leurs récompenses ne faussent pas les calculs
    objectiveIndex: opts.objectiveIndex ?? 999,
    prestige: { ...s.prestige, refoundations: opts.refoundations ?? 0, upgrades: opts.upgrades ?? {} },
  };
}
