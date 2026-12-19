import { REFOUNDATION_UNLOCKS } from '../content/refoundation';
import { UPGRADES } from '../content/upgrades';
import { Decimal } from '../core/decimal';
import { nextRandom } from '../core/rng';
import { newGame } from '../core/state';
import type { GameState } from '../core/types';
import { hasResearch } from './unlocks';

export function plansGain(s: GameState): Decimal {
  const metal = s.stats.producedRun.metal;
  if (metal.lte(0)) return new Decimal(0);
  return metal.div(1e6).pow(0.4).mul(10).floor();
}

export function canRefound(s: GameState): boolean {
  return hasResearch(s, 'ere_station') && plansGain(s).gte(1);
}

export function refound(s: GameState, now: number): GameState {
  if (!canRefound(s)) return s;
  const gain = plansGain(s);
  const [, seed] = nextRandom(s.seed);
  const prestige = { ...s.prestige, plans: s.prestige.plans.add(gain), plansEver: s.prestige.plansEver.add(gain), refoundations: s.prestige.refoundations + 1 };
  return newGame(now, seed, { prestige, objectiveIndex: s.objectiveIndex, achievements: s.achievements, stats: s.stats });
}

export function nextRefoundationUnlock(s: GameState): string | null {
  return REFOUNDATION_UNLOCKS.find(u => u.count > s.prestige.refoundations)?.text ?? null;
}

/** Nouveauté débloquée exactement par la prochaine refondation (ou null). */
export function unlockAtNextRefoundation(s: GameState): string | null {
  return REFOUNDATION_UNLOCKS.find(u => u.count === s.prestige.refoundations + 1)?.text ?? null;
}

function def(id: string) {
  const u = UPGRADES.find(x => x.id === id);
  if (!u) throw new Error(`Amélioration inconnue : ${id}`);
  return u;
}

export function upgradeLevel(s: GameState, id: string): number {
  return s.prestige.upgrades[id] ?? 0;
}

export function upgradeCost(s: GameState, id: string): number {
  return def(id).cost(upgradeLevel(s, id));
}

export function canBuyUpgrade(s: GameState, id: string): boolean {
  return upgradeLevel(s, id) < def(id).maxLevel && s.prestige.plans.gte(upgradeCost(s, id));
}

export function buyUpgrade(s: GameState, id: string): GameState {
  if (!canBuyUpgrade(s, id)) return s;
  return { ...s, prestige: { ...s.prestige, plans: s.prestige.plans.sub(upgradeCost(s, id)), upgrades: { ...s.prestige.upgrades, [id]: upgradeLevel(s, id) + 1 } } };
}
