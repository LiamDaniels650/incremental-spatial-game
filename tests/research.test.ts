import { researchCost, researchStatus, canResearch, buyResearch, offlineCapHours, eventRateMultiplier } from '../src/systems/research';
import { era } from '../src/systems/unlocks';
import { game } from './helpers/state';

const rich = (extra: Parameters<typeof game>[0] = {}) => game({ res: { research: 1e9, metal: 1e9, components: 1e9 }, ...extra });

test('achat', () => {
  const s = buyResearch(game({ res: { research: 100 } }), 'forets_trempes');
  expect(s.research).toContain('forets_trempes');
  expect(s.resources.research.toNumber()).toBe(80);
});

test('prérequis', () => {
  expect(researchStatus(rich(), 'automatisation')).toBe('locked');
  expect(canResearch(rich(), 'automatisation')).toBe(false);
  expect(researchStatus(rich({ research: ['calcul'] }), 'automatisation')).toBe('available');
});

test('pas deux fois', () => {
  const s = buyResearch(rich(), 'filtres_o2');
  expect(researchStatus(s, 'filtres_o2')).toBe('done');
  expect(buyResearch(s, 'filtres_o2')).toBe(s);
});

test('inabordable → même objet', () => {
  const s = game({ res: { research: 10 } });
  expect(buyResearch(s, 'forets_trempes')).toBe(s);
});

test('coût en métal de ere_station et passage en ère 2', () => {
  const s = game({ res: { research: 15000, metal: 29999 }, research: ['automatisation', 'extension_2'] });
  expect(canResearch(s, 'ere_station')).toBe(false);
  const s2 = buyResearch({ ...s, resources: { ...s.resources, metal: s.resources.metal.add(1) } }, 'ere_station');
  expect(s2.resources.metal.toNumber()).toBe(0);
  expect(era(s2)).toBe(2);
});

test('extension_1 agrandit à 4×4 sans perdre de module', () => {
  const s = buyResearch(rich({ bays: { 4: ['command', 1], 0: ['drill', 3] } }), 'extension_1');
  expect(s.grid.size).toBe(4);
  expect(s.grid.bays.filter(Boolean).map(b => b!.module).sort()).toEqual(['command', 'drill']);
});

test('archives', () => {
  expect(researchCost(game({ upgrades: { archives: 1 } }), 'raffinage').research!.toNumber()).toBe(75);
});

test('plafond hors-ligne', () => {
  expect(offlineCapHours(game())).toBe(8);
  expect(offlineCapHours(game({ research: ['mise_en_veille'] }))).toBe(16);
  expect(offlineCapHours(game({ research: ['mise_en_veille', 'hibernation'] }))).toBe(48);
  expect(offlineCapHours(game({ research: ['mise_en_veille', 'hibernation'], upgrades: { veille_longue: 1 } }))).toBe(56);
});

test('fréquence des événements', () => {
  expect(eventRateMultiplier(game())).toBe(1);
  expect(eventRateMultiplier(game({ research: ['capteurs', 'protocoles_crise'], upgrades: { sondes: 1 } }))).toBeCloseTo(1.5 * 1.25 * 1.25);
});
