import { D, ZERO } from './decimal';
import { RESOURCE_IDS, type GameState, type Grid, type ResourceId } from './types';
import type { Decimal } from './decimal';

export const CURRENT_VERSION = 1;

function zeroes(): Record<ResourceId, Decimal> {
  return Object.fromEntries(RESOURCE_IDS.map(r => [r, ZERO])) as Record<ResourceId, Decimal>;
}

export function emptyGrid(size: number): Grid {
  const bays: Grid['bays'] = new Array(size * size).fill(null);
  const c = Math.floor(size / 2);
  // pour une taille paire, le « centre » est la case (c-1, c-1) afin de rester cohérent avec resizeGrid
  const center = size % 2 === 1 ? c * size + c : (c - 1) * size + (c - 1);
  bays[center] = { module: 'command', level: 1, disabledUntil: 0 };
  return { size, bays };
}

export function newGame(
  now: number,
  seed: number,
  carry?: Pick<GameState, 'prestige' | 'objectiveIndex' | 'achievements' | 'stats'>,
): GameState {
  const upgrades = carry?.prestige.upgrades ?? {};
  const resources = zeroes();
  resources.ore = D(upgrades.demarrage_rapide ? 1000 : 30);
  resources.oxygen = D(upgrades.demarrage_rapide ? 500 : 100);
  const research = upgrades.heritage ? ['raffinage', 'extension_1'] : [];
  const size = upgrades.grille_prefab || upgrades.heritage ? 4 : 3;
  return {
    version: CURRENT_VERSION,
    seed,
    clock: 0,
    lastTick: now,
    resources,
    grid: emptyGrid(size),
    research,
    effects: [],
    event: null,
    nextEventAt: 300,
    objectiveIndex: carry?.objectiveIndex ?? 0,
    achievements: carry ? [...carry.achievements] : [],
    stats: carry
      ? { ...carry.stats, produced: { ...carry.stats.produced }, producedRun: zeroes(), oxygenOutThisRun: false }
      : { activeTime: 0, offlineTime: 0, produced: zeroes(), producedRun: zeroes(), eventsResolved: 0, longestOffline: 0, maxLevel: 1, oxygenOutThisRun: false },
    prestige: carry
      ? { ...carry.prestige, upgrades: { ...carry.prestige.upgrades } }
      : { plans: ZERO, plansEver: ZERO, upgrades: {}, refoundations: 0 },
    settings: { buyAmount: 1 },
  };
}
