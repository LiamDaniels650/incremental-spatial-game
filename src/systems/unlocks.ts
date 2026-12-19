import type { Condition } from '../content/types';
import { MODULES } from '../content/modules';
import { RESEARCH } from '../content/research';
import type { GameState, ModuleId } from '../core/types';

export function hasResearch(s: GameState, id: string): boolean {
  return s.research.includes(id);
}

export function era(s: GameState): number {
  let e = 1;
  for (const r of RESEARCH) {
    if (!hasResearch(s, r.id)) continue;
    for (const eff of r.effects) if (eff.kind === 'era') e = Math.max(e, eff.era);
  }
  return e;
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
