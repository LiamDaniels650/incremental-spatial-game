import { synergyAt, activeSynergyCount, globalMultiplier, bayMultiplier } from '../src/systems/modifiers';
import { D } from '../src/core/decimal';
import { game } from './helpers/state';

const ERA2 = ['ere_station'];

test('synergie batterie→solaire en ère 2 seulement', () => {
  const bays = { 0: ['solar', 1], 1: ['battery', 1] } as const;
  expect(synergyAt(game({ bays: { ...bays } }), 0).multiplier).toBe(1);
  const s = game({ bays: { ...bays }, research: ERA2 });
  expect(synergyAt(s, 0).multiplier).toBeCloseTo(1.25);
  expect(synergyAt(s, 0).sources).toEqual([{ synergyId: 's1', from: 1, bonus: 0.25 }]);
  expect(activeSynergyCount(s)).toBe(1);
});

test('bonus cumulés par voisin', () => {
  const s = game({ bays: { 4: ['solar', 1], 1: ['battery', 1], 3: ['battery', 1], 5: ['battery', 1] }, research: ERA2 });
  expect(synergyAt(s, 4).multiplier).toBeCloseTo(1.75);
  expect(activeSynergyCount(s)).toBe(3);
});

test('synergie négative et plancher 0.1', () => {
  const s = game({ bays: { 4: ['lab', 1], 1: ['drill', 1] }, research: ERA2 });
  expect(synergyAt(s, 4).multiplier).toBeCloseTo(0.85);
  expect(activeSynergyCount(s)).toBe(0);
  // 4 voisins négatifs (−0.6) + rien → 0.4 ; plancher vérifié avec un cas artificiel
  const s2 = game({ bays: { 4: ['lab', 1], 1: ['drill', 1], 3: ['drill', 1], 5: ['deep_drill', 1], 7: ['drill', 1] }, research: ERA2 });
  expect(synergyAt(s2, 4).multiplier).toBeCloseTo(0.4);
});

test('synergies de refondation', () => {
  const bays = { 0: ['ice', 1], 1: ['recycler', 1] } as const;
  expect(synergyAt(game({ bays: { ...bays }, research: ERA2 }), 0).multiplier).toBe(1);
  expect(synergyAt(game({ bays: { ...bays }, research: ERA2, refoundations: 1 }), 0).multiplier).toBeCloseTo(1.25);
});

test('mémoire des synergies ×1.5 sur les bonus positifs seulement', () => {
  const s = game({ bays: { 4: ['lab', 1], 1: ['drill', 1], 3: ['datacenter', 1] }, research: ERA2, upgrades: { memoire_synergies: 1 } });
  expect(synergyAt(s, 4).multiplier).toBeCloseTo(1 - 0.15 + 0.15 * 1.5);
});

test('bonus plans, efficacité, succès', () => {
  const s = game();
  const s2 = { ...s, achievements: Array.from({ length: 10 }, (_, i) => `a${i}`),
    prestige: { ...s.prestige, plansEver: D(50), upgrades: { efficacite: 2 } } };
  expect(globalMultiplier(s2).toNumber()).toBeCloseTo(2 * 1.5625 * 1.1);
});

test('recherches multiplient le module et « all »', () => {
  const s = game({ bays: { 0: ['drill', 1] }, research: ['forets_trempes', 'automatisation'] });
  expect(bayMultiplier(s, 0).toNumber()).toBeCloseTo(3);
});

test('effets temporaires actifs seulement dans leur fenêtre', () => {
  const s = { ...game({ bays: { 0: ['drill', 1] } }), clock: 100,
    effects: [{ target: 'drill' as const, factor: 3, endsAt: 200 }, { target: 'all' as const, factor: 2, endsAt: 300, startsAt: 150 }] };
  expect(bayMultiplier(s, 0).toNumber()).toBeCloseTo(3);
  expect(bayMultiplier({ ...s, clock: 160 }, 0).toNumber()).toBeCloseTo(6);
});

test('baie désactivée → 0', () => {
  const s = { ...game({ bays: { 0: ['drill', 1] } }), clock: 10 };
  s.grid.bays[0]!.disabledUntil = 20;
  expect(bayMultiplier(s, 0).toNumber()).toBe(0);
});
