import { MODULES } from '../content/modules';
import { RESEARCH } from '../content/research';
import { SYNERGIES } from '../content/synergies';
import { Decimal, D } from '../core/decimal';
import type { EffectTarget, GameState, ModuleId } from '../core/types';
import { neighbors } from './grid';
import { checkCondition, era, hasResearch } from './unlocks';

export function isEffectActive(s: GameState, e: GameState['effects'][number]): boolean {
  return (e.startsAt ?? -Infinity) <= s.clock && s.clock < e.endsAt;
}

/** Produit des effets temporaires actifs pour une cible. */
export function effectFactor(s: GameState, target: EffectTarget): number {
  let f = 1;
  for (const e of s.effects) if (e.target === target && isEffectActive(s, e)) f *= e.factor;
  return f;
}

function researchMult(s: GameState, target: ModuleId | 'all' | 'energy'): number {
  let m = 1;
  for (const r of RESEARCH) {
    if (!hasResearch(s, r.id)) continue;
    for (const e of r.effects) if (e.kind === 'mult' && e.target === target) m *= e.factor;
  }
  return m;
}

export interface SynergySource { synergyId: string; from: number; bonus: number }

export function synergyAt(s: GameState, index: number): { multiplier: number; sources: SynergySource[] } {
  const bay = s.grid.bays[index];
  if (!bay || era(s) < 2) return { multiplier: 1, sources: [] };
  const sources: SynergySource[] = [];
  const memory = s.prestige.upgrades.memoire_synergies ? 1.5 : 1;
  for (const syn of SYNERGIES) {
    if (!syn.targets.includes(bay.module) || !checkCondition(s, syn.unlock)) continue;
    for (const n of neighbors(s.grid.size, index)) {
      const nb = s.grid.bays[n];
      if (nb && syn.sources.includes(nb.module)) {
        sources.push({ synergyId: syn.id, from: n, bonus: syn.bonus > 0 ? syn.bonus * memory : syn.bonus });
      }
    }
  }
  const total = sources.reduce((a, x) => a + x.bonus, 0);
  return { multiplier: Math.max(0.1, 1 + total), sources };
}

export function activeSynergyCount(s: GameState): number {
  let n = 0;
  s.grid.bays.forEach((_, i) => { n += synergyAt(s, i).sources.filter(x => x.bonus > 0).length; });
  return n;
}

export function negativeSynergyCount(s: GameState): number {
  let n = 0;
  s.grid.bays.forEach((_, i) => { n += synergyAt(s, i).sources.filter(x => x.bonus < 0).length; });
  return n;
}

export function globalMultiplier(s: GameState): Decimal {
  const plans = s.prestige.plansEver.mul(0.02).add(1);
  const eff = Math.pow(1.25, s.prestige.upgrades.efficacite ?? 0);
  const ach = 1 + 0.01 * s.achievements.length;
  return plans.mul(researchMult(s, 'all') * eff * ach * effectFactor(s, 'all'));
}

/** Multiplicateur propre au module de la baie (sans le global) : recherche, synergie, effets. */
export function localMultiplier(s: GameState, index: number): number {
  const bay = s.grid.bays[index];
  if (!bay) return 0;
  if (bay.disabledUntil > s.clock) return 0;
  let m = researchMult(s, bay.module) * synergyAt(s, index).multiplier * effectFactor(s, bay.module);
  if (MODULES[bay.module].produces.energy) m *= researchMult(s, 'energy');
  return m;
}

export function bayMultiplier(s: GameState, index: number): Decimal {
  const local = localMultiplier(s, index);
  if (local === 0) return D(0);
  return globalMultiplier(s).mul(local);
}
