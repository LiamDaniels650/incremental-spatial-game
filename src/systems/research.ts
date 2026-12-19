import { RESEARCH } from '../content/research';
import type { ResearchDef } from '../content/types';
import { D } from '../core/decimal';
import type { Cost, GameState, ResourceId } from '../core/types';
import { canAfford, pay, resizeGrid } from './grid';
import { hasResearch } from './unlocks';

const BY_ID = new Map(RESEARCH.map(r => [r.id, r]));

export function researchDef(id: string): ResearchDef {
  const r = BY_ID.get(id);
  if (!r) throw new Error(`Recherche inconnue : ${id}`);
  return r;
}

export function researchCost(s: GameState, id: string): Cost {
  const mult = s.prestige.upgrades.archives ? 0.75 : 1;
  const out: Cost = {};
  for (const [r, v] of Object.entries(researchDef(id).cost) as [ResourceId, number][]) out[r] = D(v * mult);
  return out;
}

export function researchStatus(s: GameState, id: string): 'done' | 'available' | 'locked' {
  if (hasResearch(s, id)) return 'done';
  return researchDef(id).requires.every(q => hasResearch(s, q)) ? 'available' : 'locked';
}

export function canResearch(s: GameState, id: string): boolean {
  return researchStatus(s, id) === 'available' && canAfford(s, researchCost(s, id));
}

export function buyResearch(s: GameState, id: string): GameState {
  if (!canResearch(s, id)) return s;
  let next = pay(s, researchCost(s, id));
  next = { ...next, research: [...next.research, id] };
  for (const e of researchDef(id).effects) {
    if (e.kind === 'gridSize') next = { ...next, grid: resizeGrid(next.grid, e.size) };
  }
  return next;
}

export function offlineCapHours(s: GameState): number {
  let h = 8;
  for (const r of RESEARCH) if (hasResearch(s, r.id)) for (const e of r.effects) if (e.kind === 'offlineCap') h = Math.max(h, e.hours);
  return h + (s.prestige.upgrades.veille_longue ? 8 : 0);
}

export function eventRateMultiplier(s: GameState): number {
  let m = s.prestige.upgrades.sondes ? 1.25 : 1;
  for (const r of RESEARCH) if (hasResearch(s, r.id)) for (const e of r.effects) if (e.kind === 'eventRate') m *= e.factor;
  return m;
}
