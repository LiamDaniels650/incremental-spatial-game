import { laborMinutes, produce, type Worker } from '../src/systems/production';
import { baseQuality, displayQuality, makerLevel, productQuality, shelfLife, tierOf } from '../src/systems/quality';
import { productQty } from '../src/systems/inventory';
import { marketStall } from '../src/core/state';
import type { GameState, Lot } from '../src/core/types';
import { game } from './helpers/state';

const founder = (minutes = 600): Worker => ({ id: 'founder', craft: 'any', level: 0, minutes, speed: 1 });
const lots = (qty: number): Lot[] => [{ qty, expires: null, tier: 'standard' }];
const stocked = (patch: Partial<GameState> = {}) => game({ cash: 1000, ingredients: { farine: lots(1000), levure: lots(50), beurre: lots(50), sucre: lots(50), oeufs: lots(500), lait: lots(50), chocolat: lots(50) }, ...patch });
const employee = (id: string, role: 'boulanger' | 'patissier', level: number, traits: string[] = []) => ({
  id, firstName: 'A', lastName: 'B', role, level, xp: 0, speed: 1, traits, salary: 2000, morale: 70, shopId: 'marche',
  restDays: [6, 0], hiredDay: 0, sickUntil: null, leavingDay: null, raiseRequested: false, lastRaiseDay: 0,
}) as GameState['staff'][number];

test('fondateur pain niveau 2 : 100 baguettes demandent 132 minutes', () => {
  const s = stocked();
  expect(100 * laborMinutes(s, 'baguette', 2, s.shops[0])).toBeCloseTo(132, 6);
});

test('le pétrin réduit de 15 % le temps du pain', () => {
  const shop = { ...marketStall(), equipment: { ...marketStall().equipment, petrin: 'petrin' as const } };
  expect(laborMinutes(stocked(), 'baguette', 2, shop)).toBeCloseTo(1.2 * 1.1 * 0.85, 6);
  expect(laborMinutes(stocked(), 'croissant', 2, shop)).toBeCloseTo(2.5 * 1.1, 6);
});

test('300 baguettes avec un four de 150 places : 150 faites, limite four', () => {
  const r = produce(stocked(), 'marche', { baguette: 300 }, [founder()]);
  expect(r.made.baguette).toBe(150);
  expect(r.limits).toContain('oven');
  expect(productQty(r.state.shops[0], 'baguette')).toBe(150);
  expect(r.ovenUsed).toBe(150);
  expect(r.state.cash).toBe(1000 - 3);
});

test('2 kg de farine : 8 baguettes, limite ingrédients', () => {
  const r = produce(game({ ingredients: { farine: lots(2), levure: lots(1) } }), 'marche', { baguette: 50 }, [founder()]);
  expect(r.made.baguette).toBe(8);
  expect(r.limits).toEqual(['ingredients']);
  expect(r.state.ingredients.farine ?? []).toEqual([]);
});

test('le temps de travail limite toute la fournée du même facteur', () => {
  const r = produce(stocked(), 'marche', { baguette: 100, croissant: 100 }, [founder(132 + 165)]);
  // croissant : fondateur pâtisserie niveau 1 → 2,5 × 1,2 = 3 min ; 100 × 3 = 300 ; total 432 pour 297 dispo
  expect(r.limits).toContain('labor');
  expect(r.made.baguette).toBe(Math.floor(100 * 297 / 432));
  expect(r.made.croissant).toBe(Math.floor(100 * 297 / 432));
});

test('qualité d\u2019une baguette fraîche du fondateur niveau 2 en farine standard : 0,7, affichée 4,2', () => {
  const s = stocked();
  const level = makerLevel(s, 'marche', 'pain', [founder()]);
  expect(level).toBe(2);
  expect(tierOf(s, 'baguette')).toBe('standard');
  expect(productQuality(s, s.shops[0], 'baguette', level, 0)).toBeCloseTo(0.7, 6);
  expect(displayQuality(0.7)).toBe(4.2);
  expect(productQuality(s, s.shops[0], 'baguette', level, 1)).toBeCloseTo(0.49, 6);
  expect(displayQuality(2)).toBe(10);
});

test('farine bio : facteur de gamme 1,15 sur le pain', () => {
  const s = stocked({ ingredients: { farine: [{ qty: 100, expires: null, tier: 'bio' }], levure: [{ qty: 5, expires: null, tier: 'bio' }] } });
  expect(tierOf(s, 'baguette')).toBe('bio');
  expect(baseQuality(s, s.shops[0], 'baguette', 2)).toBeCloseTo(0.7 * 1.15, 6);
});

test('perfectionniste compte un niveau de plus ; un pâtissier fait le pain un niveau en dessous sauf polyvalent', () => {
  const base = stocked();
  const w = (id: string): Worker => ({ id, craft: 'pain', level: 0, minutes: 420, speed: 1 });
  const s1 = { ...base, staff: [employee('b', 'boulanger', 3, ['perfectionniste'])] };
  expect(makerLevel(s1, 'marche', 'pain', [w('b')])).toBe(4);
  const s2 = { ...base, staff: [employee('p', 'patissier', 3)] };
  expect(makerLevel(s2, 'marche', 'pain', [{ ...w('p'), craft: 'patisserie' }])).toBe(2);
  const s3 = { ...base, staff: [employee('p', 'patissier', 3, ['polyvalent'])] };
  expect(makerLevel(s3, 'marche', 'pain', [{ ...w('p'), craft: 'patisserie' }])).toBe(3);
});

test('plan vide ou personne : rien n\u2019est fait, nombres finis', () => {
  const empty = produce(stocked(), 'marche', {}, [founder()]);
  expect(empty.made).toEqual({});
  expect(empty.ovenUsed).toBe(0);
  const nobody = produce(stocked(), 'marche', { baguette: 50 }, []);
  expect(nobody.made.baguette ?? 0).toBe(0);
  expect(nobody.limits).toContain('labor');
  expect(Number.isFinite(nobody.state.cash)).toBe(true);
  const noOven = produce(stocked({ effects: [{ kind: 'oven', value: 0, until: 5 }] }), 'marche', { baguette: 50 }, [founder()]);
  expect(noOven.made.baguette ?? 0).toBe(0);
});

test('la production donne de l\u2019expérience au fondateur dans le métier pratiqué', () => {
  const r = produce(stocked(), 'marche', { baguette: 100 }, [founder()]);
  expect(r.state.founder.skills.pain.xp).toBeCloseTo(132 / 60, 6);
});

test('durée de vie allongée par la chambre froide et la vitrine réfrigérée', () => {
  const shop = { ...marketStall(), equipment: { ...marketStall().equipment, froid: 'chambre_froide' as const, vitrine: 'vitrine_froide' as const } };
  expect(shelfLife(shop, 'croissant')).toBe(3);
  expect(shelfLife(shop, 'baguette')).toBe(2);
  expect(shelfLife(marketStall(), 'baguette')).toBe(1);
});

test('un plan tout juste couvert (à l’arrondi près) ne signale aucune limite', () => {
  // le fondateur a 52,8 min ; 40 baguettes en demandent 52,800000000000004 en virgule flottante
  const s = game({ ingredients: { farine: lots(10), levure: lots(0.2) } });
  const need = 40 * laborMinutes(s, 'baguette', makerLevel(s, 'marche', 'pain', [founder()]), s.shops[0]);
  const r = produce(s, 'marche', { baguette: 40 }, [founder(need * (1 - 1e-12))]);
  expect(r.made.baguette).toBe(40);
  expect(r.limits).toEqual([]);
});

test('sans beurre, les croissants manquent mais les baguettes se font', () => {
  const r = produce(game({ ingredients: { farine: lots(100), levure: lots(5) } }), 'marche', { baguette: 50, croissant: 20 }, [founder()]);
  expect(r.made.baguette).toBe(50);
  expect(r.made.croissant).toBeUndefined();
  expect(r.limits).toEqual(['ingredients']);
});

test('un ingrédient partagé et insuffisant réduit d’autant chaque produit qui l’utilise', () => {
  const s = game({ ingredients: { farine: lots(10), levure: lots(5) } });
  const r = produce(s, 'marche', { baguette: 40 }, [founder()]);
  expect(r.made.baguette).toBe(40);
  const both = produce(game({ ingredients: { farine: lots(5), levure: lots(5) } }), 'marche', { baguette: 40 }, [founder()]);
  expect(both.made.baguette).toBe(20);
  expect(both.limits).toEqual(['ingredients']);
});
