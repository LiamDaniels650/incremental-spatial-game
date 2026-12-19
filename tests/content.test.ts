import {
  INGREDIENTS, SUPPLIERS, PRODUCTS, TRAININGS, SEGMENTS, DISTRICTS, RIVALS, ROLES, TRAITS, EQUIPMENT, MARKETING,
  LOANS, EVENTS, OBJECTIVES, ACHIEVEMENTS, CHALLENGE_TEMPLATES, FIRST_NAMES, LAST_NAMES, CONTRACT_TEMPLATES,
} from '../src/content';
import { newGame } from '../src/core/state';

const ids = (o: Record<string, { id: string }>) => Object.values(o).map(x => x.id);

test('effectifs du contenu', () => {
  expect(Object.keys(INGREDIENTS)).toHaveLength(11);
  expect(Object.keys(SUPPLIERS)).toHaveLength(5);
  expect(Object.keys(PRODUCTS)).toHaveLength(12);
  expect(Object.keys(TRAININGS)).toHaveLength(6);
  expect(Object.keys(SEGMENTS)).toHaveLength(5);
  expect(Object.keys(DISTRICTS)).toHaveLength(6);
  expect(Object.keys(RIVALS)).toHaveLength(7);
  expect(Object.keys(ROLES)).toHaveLength(6);
  expect(Object.keys(TRAITS)).toHaveLength(11);
  expect(Object.keys(EQUIPMENT)).toHaveLength(12);
  expect(Object.keys(MARKETING)).toHaveLength(6);
  expect(Object.keys(LOANS)).toHaveLength(4);
  expect(EVENTS).toHaveLength(25);
  expect(OBJECTIVES).toHaveLength(32);
  expect(ACHIEVEMENTS).toHaveLength(26);
  expect(CHALLENGE_TEMPLATES).toHaveLength(8);
  expect(CONTRACT_TEMPLATES.length).toBeGreaterThanOrEqual(4);
  expect(FIRST_NAMES).toHaveLength(40);
  expect(LAST_NAMES).toHaveLength(40);
});

test('identifiants uniques et clés cohérentes', () => {
  for (const coll of [INGREDIENTS, SUPPLIERS, PRODUCTS, TRAININGS, SEGMENTS, DISTRICTS, RIVALS, ROLES, TRAITS, EQUIPMENT, MARKETING, LOANS]) {
    for (const [k, v] of Object.entries(coll)) expect((v as { id: string }).id).toBe(k);
  }
  expect(new Set(EVENTS.map(e => e.id)).size).toBe(EVENTS.length);
  expect(new Set(ACHIEVEMENTS.map(a => a.id)).size).toBe(ACHIEVEMENTS.length);
});

test('références valides', () => {
  for (const p of Object.values(PRODUCTS)) {
    for (const i of Object.keys(p.recipe)) expect(ids(INGREDIENTS)).toContain(i);
    if (p.unlock.training) expect(TRAININGS[p.unlock.training].product).toBe(p.id);
  }
  for (const s of Object.values(SEGMENTS)) {
    for (const b of s.basket) expect(ids(PRODUCTS)).toContain(b.product);
    expect(s.slots.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 3);
    expect(s.days).toHaveLength(7);
  }
  for (const d of Object.values(DISTRICTS)) for (const r of d.rivals) expect(ids(RIVALS)).toContain(r);
  for (const sup of Object.values(SUPPLIERS)) for (const i of sup.ingredients) expect(ids(INGREDIENTS)).toContain(i);
  for (const c of CONTRACT_TEMPLATES) expect(ids(PRODUCTS)).toContain(c.product);
  for (const e of EVENTS) expect(e.choices.length).toBeGreaterThanOrEqual(1);
});

test('valeurs clés', () => {
  expect(PRODUCTS.croissant.recipe.beurre).toBe(0.025);
  expect(PRODUCTS.macarons.shelfLife).toBe(5);
  expect(SEGMENTS.gourmets.alpha).toBe(2.2);
  expect(DISTRICTS.centre.rent).toBe(3200);
  expect(ROLES.gerant.salaries[4]).toBe(5000);
  expect(EQUIPMENT.four_sole.ovenCapacity).toBe(1800);
  expect(LOANS.pret_honneur.max).toBe(8000);
  expect(SUPPLIERS.grossiste.minimum).toBe(100);
  expect(INGREDIENTS.amandes.price).toBe(14);
});

test('la nouvelle partie reprend les valeurs du contenu', () => {
  const s = newGame(1);
  for (const p of s.recipes) expect(s.prices[p]).toBe(PRODUCTS[p].refPrice);
  const r = s.rivals[0];
  expect(r.priceIndex).toBe(RIVALS[r.id].priceIndex);
  expect(r.reputation).toBe(RIVALS[r.id].reputation);
  expect(DISTRICTS.marche.rivals).toEqual(['fournil_marche']);
});
