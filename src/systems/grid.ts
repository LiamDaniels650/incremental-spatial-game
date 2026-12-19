import { MODULES } from '../content/modules';
import { RESEARCH } from '../content/research';
import { Decimal, D } from '../core/decimal';
import type { Cost, GameState, Grid, ModuleId, ResourceId } from '../core/types';
import { era, hasResearch, isModuleUnlocked } from './unlocks';

export { era, isModuleUnlocked, hasResearch } from './unlocks';

export function costMultiplier(s: GameState): number {
  let m = 1;
  for (const r of RESEARCH) if (hasResearch(s, r.id)) for (const e of r.effects) if (e.kind === 'costMult') m *= e.factor;
  return m;
}

export function growthFor(s: GameState, id: ModuleId): number {
  const g = MODULES[id].growth;
  return s.prestige.upgrades.economie_echelle ? Math.max(1.01, g - 0.01) : g;
}

function entries(c: Partial<Record<ResourceId, number>>): [ResourceId, number][] {
  return Object.entries(c) as [ResourceId, number][];
}

export function levelCost(s: GameState, id: ModuleId, level: number): Cost {
  return bulkCost(s, id, level, 1);
}

/** Coût cumulé des niveaux from → from+n. */
export function bulkCost(s: GameState, id: ModuleId, from: number, n: number): Cost {
  const g = growthFor(s, id);
  const mult = costMultiplier(s);
  const out: Cost = {};
  for (const [r, base] of entries(MODULES[id].baseCost)) {
    const first = D(base * mult).mul(Decimal.pow(g, from));
    out[r] = g === 1 ? first.mul(n) : first.mul(Decimal.pow(g, n).sub(1)).div(g - 1);
  }
  return out;
}

export function canAfford(s: GameState, cost: Cost): boolean {
  return (Object.entries(cost) as [ResourceId, Decimal][]).every(([r, v]) => s.resources[r].gte(v));
}

export function pay(s: GameState, cost: Cost): GameState {
  const resources = { ...s.resources };
  for (const [r, v] of Object.entries(cost) as [ResourceId, Decimal][]) resources[r] = Decimal.max(0, resources[r].sub(v));
  return { ...s, resources };
}

/** Nombre maximal de niveaux achetables d'un coup pour la baie. */
export function maxAffordable(s: GameState, bayIndex: number): number {
  const bay = s.grid.bays[bayIndex];
  if (!bay || MODULES[bay.module].fixed) return 0;
  return maxLevelsFrom(s, bay.module, bay.level);
}

function maxLevelsFrom(s: GameState, id: ModuleId, from: number): number {
  const g = growthFor(s, id);
  const mult = costMultiplier(s);
  let n = Infinity;
  for (const [r, base] of entries(MODULES[id].baseCost)) {
    const first = D(base * mult).mul(Decimal.pow(g, from));
    const have = s.resources[r];
    const k = g === 1 ? have.div(first).floor().toNumber()
      : have.mul(g - 1).div(first).add(1).log(g).floor().toNumber();
    n = Math.min(n, k);
  }
  if (!Number.isFinite(n)) n = 0;
  n = Math.max(0, Math.min(n, 1e6));
  while (n > 0 && !canAfford(s, bulkCost(s, id, from, n))) n--;
  return n;
}

function setBay(s: GameState, index: number, bay: Grid['bays'][number]): GameState {
  const bays = s.grid.bays.slice();
  bays[index] = bay;
  return { ...s, grid: { ...s.grid, bays } };
}

export function isEdge(size: number, index: number): boolean {
  const x = index % size, y = Math.floor(index / size);
  return x === 0 || y === 0 || x === size - 1 || y === size - 1;
}

export function neighbors(size: number, index: number): number[] {
  const x = index % size, y = Math.floor(index / size);
  const out: number[] = [];
  if (x > 0) out.push(index - 1);
  if (x < size - 1) out.push(index + 1);
  if (y > 0) out.push(index - size);
  if (y < size - 1) out.push(index + size);
  return out;
}

export function canBuild(s: GameState, bayIndex: number, id: ModuleId): boolean {
  if (s.grid.bays[bayIndex] !== null || bayIndex < 0 || bayIndex >= s.grid.bays.length) return false;
  if (!isModuleUnlocked(s, id)) return false;
  if (MODULES[id].edgeOnly && !isEdge(s.grid.size, bayIndex)) return false;
  return canAfford(s, levelCost(s, id, 0));
}

export function build(s: GameState, bayIndex: number, id: ModuleId): GameState {
  if (!canBuild(s, bayIndex, id)) return s;
  const paid = pay(s, levelCost(s, id, 0));
  return setBay(paid, bayIndex, { module: id, level: 1, disabledUntil: 0 });
}

export function upgrade(s: GameState, bayIndex: number, n: number | 'max'): GameState {
  const bay = s.grid.bays[bayIndex];
  if (!bay || MODULES[bay.module].fixed) return s;
  const max = maxAffordable(s, bayIndex);
  const k = n === 'max' ? max : Math.min(n, max);
  if (k <= 0) return s;
  const paid = pay(s, bulkCost(s, bay.module, bay.level, k));
  const level = bay.level + k;
  const next = setBay(paid, bayIndex, { ...bay, level });
  return { ...next, stats: { ...next.stats, maxLevel: Math.max(next.stats.maxLevel, level) } };
}

export function demolish(s: GameState, bayIndex: number): GameState {
  const bay = s.grid.bays[bayIndex];
  if (!bay || MODULES[bay.module].fixed) return s;
  return setBay(s, bayIndex, null);
}

export function swap(s: GameState, a: number, b: number): GameState {
  if (a === b || era(s) < 2) return s;
  const A = s.grid.bays[a], B = s.grid.bays[b];
  if (!A && !B) return s;
  if ((A && MODULES[A.module].fixed) || (B && MODULES[B.module].fixed)) return s;
  if (A && MODULES[A.module].edgeOnly && !isEdge(s.grid.size, b)) return s;
  if (B && MODULES[B.module].edgeOnly && !isEdge(s.grid.size, a)) return s;
  const bays = s.grid.bays.slice();
  bays[a] = B; bays[b] = A;
  return { ...s, grid: { ...s.grid, bays } };
}

export function resizeGrid(grid: Grid, size: number): Grid {
  if (size <= grid.size) return grid;
  const off = Math.floor((size - grid.size) / 2);
  const bays: Grid['bays'] = new Array(size * size).fill(null);
  grid.bays.forEach((b, i) => {
    const x = i % grid.size, y = Math.floor(i / grid.size);
    bays[(y + off) * size + (x + off)] = b;
  });
  return { size, bays };
}
