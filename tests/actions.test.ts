import { buyEquipment, buyTraining, setFounderHours, setPlan, setPrice, setStandingOrder, removeStandingOrder, toggleDay, toggleSlot } from '../src/systems/actions';
import { assignManager, canCreateCompany, canOpenShop, createCompany, openLab, openShop } from '../src/systems/stages';
import { emptyMonth } from '../src/core/state';
import type { Employee } from '../src/core/types';
import { game } from './helpers/state';

const emp = (id: string, role: Employee['role'] = 'vendeur'): Employee => ({ id, firstName: 'A', lastName: id, role, level: 1, xp: 0, speed: 1, traits: [], salary: 1700, morale: 70, shopId: 'b-tilleuls', restDays: [6, 0], hiredDay: 0, sickUntil: null, leavingDay: null, raiseRequested: false, lastRaiseDay: 0 });

test('prix bornés entre 0,25 et 4 × la référence, au centime', () => {
  expect(setPrice(game(), 'baguette', 10).prices.baguette).toBe(4.8);
  expect(setPrice(game(), 'baguette', 0.1).prices.baguette).toBe(0.3);
  expect(setPrice(game(), 'baguette', 1.234).prices.baguette).toBe(1.23);
  const s = game();
  expect(setPrice(s, 'tarte', 20)).toBe(s);
});

test('plan de production : recettes connues seulement, quantités entières positives', () => {
  const s = game();
  expect(setPlan(s, 'marche', 'baguette', 40.6).shops[0].plan.baguette).toBe(40);
  expect(setPlan(s, 'marche', 'tarte', 3)).toBe(s);
  expect(setPlan(s, 'marche', 'baguette', -5).shops[0].plan.baguette).toBe(0);
});

test('créneaux et jours : pas sur l\u2019étal du marché', () => {
  const s = game();
  expect(toggleSlot(s, 'marche', 2)).toBe(s);
  expect(toggleDay(s, 'marche', 0)).toBe(s);
});

test('formation : prix, niveau de pâtisserie requis, recette ajoutée', () => {
  const s = buyTraining(game({ cash: 1000 }), 'viennoiseries');
  expect(s.cash).toBe(850);
  expect(s.recipes).toContain('pain_choc');
  expect(s.prices.pain_choc).toBe(1.45);
  expect(buyTraining(game({ cash: 1000 }), 'tartes').recipes).not.toContain('tarte');
  expect(buyTraining(game({ cash: 1000, flags: { trainingDiscount: 1 } }), 'viennoiseries').cash).toBe(925);
});

test('équipement : remplace l\u2019ancien et le revend 30 %', () => {
  const s = buyEquipment(game({ cash: 3000 }), 'marche', 'four_ventile');
  expect(s.shops[0].equipment.four).toBe('four_ventile');
  expect(s.cash).toBe(500);
  expect(s.flags.equipement_achete).toBe(1);
  expect(buyEquipment(game({ cash: 30000 }), 'marche', 'four_sole').cash).toBe(30000);
  const again = buyEquipment(game({ cash: 30000, stage: 2, shops: [{ ...game().shops[0], equipment: { four: 'four_ventile' } }] }), 'marche', 'four_sole');
  expect(again.cash).toBe(30000 - 9000 + 750);
});

test('heures du fondateur et commandes permanentes', () => {
  expect(setFounderHours(game(), { production: 10, sales: 6, admin: 1 }).founder.hours).toEqual({ production: 10, sales: 4, admin: 0 });
  const s = setStandingOrder(game(), { ingredient: 'farine', supplier: 'grossiste', min: 20, target: 150 });
  expect(s.standingOrders).toHaveLength(1);
  expect(setStandingOrder(s, { ingredient: 'farine', supplier: 'grossiste', min: 30, target: 150 }).standingOrders[0].min).toBe(30);
  expect(removeStandingOrder(s, 'farine').standingOrders).toHaveLength(0);
});

test('ouvrir la boutique : 10 jours de marché, pas-de-porte + 3 mois de loyer', () => {
  expect(canOpenShop(game({ cash: 40000, stats: { marketDays: 9 } }), 'tilleuls')).toBe(false);
  const ready = game({ cash: 40000, stats: { marketDays: 10 }, shops: [{ ...game().shops[0], equipment: { four: 'four_ventile', petrin: 'petrin' } }] });
  expect(canOpenShop(ready, 'tilleuls')).toBe(true);
  expect(canOpenShop(ready, 'marche')).toBe(false);
  const s = openShop(ready, 'tilleuls');
  expect(s.stage).toBe(2);
  expect(s.cash).toBe(40000 - 25000 - 4200);
  expect(s.shops).toHaveLength(1);
  expect(s.shops[0].district).toBe('tilleuls');
  expect(s.shops[0].equipment).toEqual({ four: 'four_ventile', petrin: 'petrin' });
  expect(s.shops[0].deposit).toBe(4200);
  expect(s.founder.shopId).toBe(s.shops[0].id);
  expect(s.flags.boutique_jour).toBe(s.day);
  expect(canOpenShop(s, 'centre')).toBe(false);
});

test('créer la société : un an de boutique, 20 000 € de CA le mois dernier et 3 employés', () => {
  const base = game({ stage: 2, day: 400, flags: { boutique_jour: 30 }, cash: 5000, shops: [{ ...game().shops[0], id: 'b-tilleuls', district: 'tilleuls' }], months: [{ ...emptyMonth(0), revenue: 21000 }] });
  expect(canCreateCompany({ ...base, day: 394, staff: [emp('a'), emp('b'), emp('c')] })).toBe(false);
  expect(canCreateCompany({ ...base, staff: [emp('a'), emp('b')] })).toBe(false);
  expect(canCreateCompany({ ...base, staff: [emp('a'), emp('b'), emp('c')], months: [{ ...emptyMonth(0), revenue: 19000 }] })).toBe(false);
  const s = createCompany({ ...base, staff: [emp('a'), emp('b'), emp('c')] });
  expect(s.stage).toBe(3);
  expect(s.cash).toBe(3500);
});

test('étape 3 : deuxième boutique, laboratoire, gérant', () => {
  let s = game({ stage: 3, cash: 200000, shops: [{ ...game().shops[0], id: 'b-tilleuls', district: 'tilleuls' }], staff: [emp('g', 'gerant')] });
  expect(canOpenShop(s, 'tilleuls')).toBe(false);
  s = openShop(s, 'centre');
  expect(s.shops).toHaveLength(2);
  expect(s.cash).toBe(200000 - 60000 - 9600);
  s = openLab(s);
  expect(s.lab).not.toBeNull();
  expect(s.cash).toBe(200000 - 60000 - 9600 - 40000);
  s = assignManager(s, 'b-centre', 'g');
  expect(s.shops[1].managerId).toBe('g');
  expect(s.staff[0].shopId).toBe('b-centre');
  expect(assignManager(s, 'b-centre', 'nobody')).toBe(s);
});

import { buyForPlan, missingForPlan, unitCost } from '../src/systems/actions';
import { resolveEventSeeded } from '../src/systems/events';

test('ce qui manque pour le plan, puis achat au supermarché', () => {
  const s = setPlan(game({ cash: 500 }), 'marche', 'baguette', 40);
  expect(missingForPlan(s)).toEqual({ farine: 10, levure: 0.2 });
  const bought = buyForPlan(s, 'supermarche');
  expect(bought.orders).toHaveLength(1);
  expect(bought.ingredients.farine).toBeUndefined();
  expect(bought.cash).toBeCloseTo(500 - (10 * 1.125 + 0.2 * 5), 2);
  expect(missingForPlan(bought)).toEqual({});
  expect(buyForPlan(game(), 'supermarche').orders).toHaveLength(0);
});

test('au grossiste, l\u2019achat est complété jusqu\u2019au minimum de commande', () => {
  const s = setPlan(game({ cash: 500 }), 'marche', 'baguette', 40);
  const bought = buyForPlan(s, 'grossiste');
  expect(bought.orders[0].cost).toBeGreaterThanOrEqual(100);
});

test('coût de revient d\u2019une baguette au prix du grossiste', () => {
  expect(unitCost('baguette')).toBeCloseTo(0.25 * 0.9 + 0.005 * 4, 6);
});

test('résoudre un événement avec la graine de la partie', () => {
  const s = { ...game({ cash: 1000, stage: 2 }), event: { id: 'appel_offres' } };
  const a = resolveEventSeeded(s, 0);
  expect(a.event).toBeNull();
  expect(a.rng).not.toBe(s.rng);
  expect(resolveEventSeeded(s, 0)).toEqual(a);
});

test('une boutique s’ouvre avec au moins un four ventilé : le fournil fait partie du bail', () => {
  const fromStall = openShop(game({ cash: 40000, stats: { marketDays: 10 } }), 'tilleuls');
  expect(fromStall.shops[0].equipment.four).toBe('four_ventile');
  const second = openShop(game({ stage: 3, cash: 200000, shops: [{ ...game().shops[0], id: 'b-tilleuls', district: 'tilleuls' }] }), 'centre');
  expect(second.shops[1].equipment.four).toBe('four_ventile');
  const better = openShop(game({ cash: 40000, stats: { marketDays: 10 }, shops: [{ ...game().shops[0], equipment: { four: 'four_sole' } }] }), 'tilleuls');
  expect(better.shops[0].equipment.four).toBe('four_sole');
});

test('ce qui manque pour le plan du jour ne compte pas les livraisons des jours suivants', () => {
  const s = game({ day: 2, ingredients: {}, orders: [
    { supplier: 'grossiste', items: { farine: 50, levure: 1 }, arrives: 4, cost: 50 },
    { supplier: 'supermarche', items: { farine: 4 }, arrives: 2, cost: 6 },
  ], shops: [{ ...game().shops[0], plan: { baguette: 40 } }] });
  expect(missingForPlan(s)).toEqual({ farine: 6, levure: 0.2 });
});
