import { MODULES } from '../content/modules';
import { SYNERGIES } from '../content/synergies';
import { Decimal, D } from '../core/decimal';
import type { EffectTarget, GameState, ModuleId } from '../core/types';
import { neighbors } from './grid';
import { checkCondition, era, researchInfo } from './unlocks';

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
  return researchInfo(s).mult.get(target) ?? 1;
}

export interface SynergySource { synergyId: string; from: number; bonus: number }
export interface SynergyResult { multiplier: number; sources: SynergySource[] }

const NONE: SynergyResult = { multiplier: 1, sources: [] };
const synergyCache = new WeakMap<GameState['grid'], { key: string; results: SynergyResult[] }>();

function computeSynergies(s: GameState): SynergyResult[] {
  if (era(s) < 2) return s.grid.bays.map(() => NONE);
  const memory = s.prestige.upgrades.memoire_synergies ? 1.5 : 1;
  const active = SYNERGIES.filter(syn => checkCondition(s, syn.unlock));
  return s.grid.bays.map((bay, index) => {
    if (!bay) return NONE;
    const sources: SynergySource[] = [];
    for (const syn of active) {
      if (!syn.targets.includes(bay.module)) continue;
      for (const n of neighbors(s.grid.size, index)) {
        const nb = s.grid.bays[n];
        if (nb && syn.sources.includes(nb.module)) {
          sources.push({ synergyId: syn.id, from: n, bonus: syn.bonus > 0 ? syn.bonus * memory : syn.bonus });
        }
      }
    }
    if (sources.length === 0) return NONE;
    const total = sources.reduce((a, x) => a + x.bonus, 0);
    return { multiplier: Math.max(0.1, 1 + total), sources };
  });
}

function allSynergies(s: GameState): SynergyResult[] {
  const key = `${era(s)}|${s.prestige.refoundations}|${s.prestige.upgrades.memoire_synergies ?? 0}`;
  const cached = synergyCache.get(s.grid);
  if (cached && cached.key === key) return cached.results;
  const results = computeSynergies(s);
  synergyCache.set(s.grid, { key, results });
  return results;
}

export function synergyAt(s: GameState, index: number): SynergyResult {
  return allSynergies(s)[index] ?? NONE;
}

export function activeSynergyCount(s: GameState): number {
  return allSynergies(s).reduce((n, r) => n + r.sources.filter(x => x.bonus > 0).length, 0);
}

export function negativeSynergyCount(s: GameState): number {
  return allSynergies(s).reduce((n, r) => n + r.sources.filter(x => x.bonus < 0).length, 0);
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
