import type { Condition } from '../content/types';
import { MODULES } from '../content/modules';
import { RESEARCH } from '../content/research';
import type { GameState, ModuleId } from '../core/types';

export function hasResearch(s: GameState, id: string): boolean {
  return researchInfo(s).set.has(id);
}

export interface ResearchInfo {
  set: Set<string>;
  era: number;
  mult: Map<string, number>;
  costMult: number;
  offlineCap: number;
  eventRate: number;
}

const infoCache = new WeakMap<string[], ResearchInfo>();

/** Données dérivées des recherches acquises, mises en cache par tableau de recherches. */
export function researchInfo(s: GameState): ResearchInfo {
  let info = infoCache.get(s.research);
  if (info) return info;
  info = { set: new Set(s.research), era: 1, mult: new Map(), costMult: 1, offlineCap: 8, eventRate: 1 };
  for (const r of RESEARCH) {
    if (!info.set.has(r.id)) continue;
    for (const e of r.effects) {
      if (e.kind === 'era') info.era = Math.max(info.era, e.era);
      else if (e.kind === 'mult') info.mult.set(e.target, (info.mult.get(e.target) ?? 1) * e.factor);
      else if (e.kind === 'costMult') info.costMult *= e.factor;
      else if (e.kind === 'offlineCap') info.offlineCap = Math.max(info.offlineCap, e.hours);
      else if (e.kind === 'eventRate') info.eventRate *= e.factor;
    }
  }
  infoCache.set(s.research, info);
  return info;
}

export function era(s: GameState): number {
  return researchInfo(s).era;
}

export function checkCondition(s: GameState, c: Condition): boolean {
  switch (c.kind) {
    case 'start': return true;
    case 'research': return hasResearch(s, c.id);
    case 'produced': return s.stats.produced[c.resource].gte(c.amount);
    case 'refoundations': return s.prestige.refoundations >= c.count;
    case 'era': return era(s) >= c.era;
  }
}

export function isModuleUnlocked(s: GameState, id: ModuleId): boolean {
  const m = MODULES[id];
  return !m.fixed && checkCondition(s, m.unlock);
}
