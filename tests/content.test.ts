import { MODULES, RESEARCH, SYNERGIES, EVENTS, UPGRADES, OBJECTIVES, ACHIEVEMENTS, REFOUNDATION_UNLOCKS, type EventEffect, type Condition } from '../src/content';
import type { ModuleId } from '../src/core/types';

const moduleIds = new Set(Object.keys(MODULES));
const researchIds = new Set(RESEARCH.map(r => r.id));

function checkCondition(c: Condition) {
  if (c.kind === 'research') expect(researchIds.has(c.id), c.id).toBe(true);
}

test('chaque prérequis de recherche existe et pas de cycle', () => {
  const byId = new Map(RESEARCH.map(r => [r.id, r]));
  for (const r of RESEARCH) for (const q of r.requires) expect(byId.has(q), `${r.id} → ${q}`).toBe(true);
  const visiting = new Set<string>(), done = new Set<string>();
  const visit = (id: string) => {
    if (done.has(id)) return;
    expect(visiting.has(id), `cycle via ${id}`).toBe(false);
    visiting.add(id); byId.get(id)!.requires.forEach(visit); visiting.delete(id); done.add(id);
  };
  RESEARCH.forEach(r => visit(r.id));
});

test('les conditions et références pointent vers des ids existants', () => {
  for (const m of Object.values(MODULES)) { checkCondition(m.unlock); expect(m.id).toBeDefined(); }
  for (const [k, m] of Object.entries(MODULES)) expect(m.id).toBe(k);
  for (const s of SYNERGIES) {
    checkCondition(s.unlock);
    [...s.sources, ...s.targets].forEach(id => expect(moduleIds.has(id), id).toBe(true));
  }
  const checkEffects = (effects: EventEffect[]) => {
    for (const e of effects) {
      if (e.kind === 'mult') (Array.isArray(e.target) ? e.target : [e.target]).forEach(t =>
        expect(moduleIds.has(t) || ['all', 'energyUse', 'crew'].includes(t), t).toBe(true));
      if (e.kind === 'disableBay' && e.module) expect(moduleIds.has(e.module)).toBe(true);
      if (e.kind === 'chance') { checkEffects(e.then); checkEffects(e.else); }
    }
  };
  for (const ev of EVENTS) {
    if (ev.condition.owns) expect(moduleIds.has(ev.condition.owns)).toBe(true);
    for (const c of ev.choices) { if (c.requires) expect(moduleIds.has(c.requires)).toBe(true); checkEffects(c.effects); }
  }
  for (const r of RESEARCH) for (const e of r.effects) if (e.kind === 'mult' && e.target !== 'all' && e.target !== 'energy')
    expect(moduleIds.has(e.target)).toBe(true);
});

test('ids uniques', () => {
  for (const list of [RESEARCH, EVENTS, UPGRADES, ACHIEVEMENTS, SYNERGIES] as { id: string }[][])
    expect(new Set(list.map(x => x.id)).size).toBe(list.length);
});

test('effectifs du contenu', () => {
  expect(Object.keys(MODULES)).toHaveLength(24);
  expect(RESEARCH).toHaveLength(36);
  expect(SYNERGIES).toHaveLength(21);
  expect(EVENTS).toHaveLength(21);
  expect(UPGRADES).toHaveLength(12);
  expect(OBJECTIVES).toHaveLength(38);
  expect(ACHIEVEMENTS).toHaveLength(36);
  expect(REFOUNDATION_UNLOCKS.length).toBeGreaterThanOrEqual(8);
});

test('chaque événement a 2 ou 3 choix dont un sans prérequis', () => {
  for (const ev of EVENTS) {
    expect(ev.choices.length, ev.id).toBeGreaterThanOrEqual(2);
    expect(ev.choices.length, ev.id).toBeLessThanOrEqual(3);
    expect(ev.choices.some(c => !c.requires), ev.id).toBe(true);
  }
});

test('valeurs clés', () => {
  expect(MODULES.drill.baseCost).toEqual({ ore: 10 });
  expect(MODULES.fusion.produces.energy).toBe(40);
  expect(MODULES.wind.edgeOnly).toBe(true);
  expect(MODULES.command.fixed).toBe(true);
  expect(RESEARCH.find(r => r.id === 'ere_station')!.cost).toEqual({ research: 15000, metal: 30000 });
  const eff = UPGRADES.find(u => u.id === 'efficacite')!;
  expect([eff.cost(0), eff.cost(1), eff.cost(2)]).toEqual([3, 6, 12]);
  const ids: ModuleId[] = ['ice', 'wind', 'antimatter'];
  for (const id of ids) expect(MODULES[id].unlock.kind).toBe('refoundations');
});
