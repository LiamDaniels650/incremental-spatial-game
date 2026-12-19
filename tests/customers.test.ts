import { logitShares, purchaseProbability, queueLeavers, rivalScore, sellDay, serviceCapacity, utility, visitors, type Seller } from '../src/systems/customers';
import { addProduct } from '../src/systems/inventory';
import { marketingBonus } from '../src/systems/marketing';
import { SEGMENTS } from '../src/content';
import type { GameState, Shop } from '../src/core/types';
import { game } from './helpers/state';

const half = () => 0.5;
const tilleuls = (stock: Partial<Record<'baguette' | 'croissant' | 'cookie' | 'campagne', number>>): Shop => {
  let shop: Shop = { id: 'b1', district: 'tilleuls', slots: [true, true, true, true], openDays: [true, true, true, true, true, true, true], equipment: { four: 'four_domestique' }, stock: {}, plan: {}, reputation: 50, loyalty: 0, managerId: null, deposit: 0, serviceBoost: 1 };
  for (const [p, q] of Object.entries(stock)) shop = addProduct(shop, p as 'baguette', q!, 0, 0.7);
  return shop;
};
const shopGame = (shop: Shop, patch: Partial<GameState> = {}) => game({ stage: 2, shops: [shop], founder: { shopId: 'b1' } as never, rivals: [{ id: 'martin', district: 'tilleuls', priceIndex: 0.9, promoUntil: null, reputation: 55, shareHistory: [], lowMonths: 0, closedSince: null }], ...patch });
const allDay = (level = 2): Seller[] => [{ id: 'founder', level, hours: [4, 3, 4, 2] }, { id: 'v', level, hours: [4, 3, 4, 2] }, { id: 'w', level, hours: [4, 3, 4, 2] }];

test('Les Tilleuls un lundi matin : 390 × 1 × 0,5 = 195 habitants ; 165,75 sous la pluie', () => {
  const s = game();
  expect(visitors(s, 'tilleuls', 'habitants', 0, half)).toBeCloseTo(195, 6);
  expect(visitors({ ...s, weather: 'pluie' }, 'tilleuls', 'habitants', 0, half)).toBeCloseTo(165.75, 6);
  expect(visitors(s, 'tilleuls', 'habitants', 0, () => 0)).toBeCloseTo(175.5, 6);
});

test('part de marché : formule logit contre Martin', () => {
  const seg = SEGMENTS.habitants;
  const you = utility(seg, 0.85, 1, 50, 0, 0);
  const martin = utility(seg, 0.7, 0.9, 55, 0, 0);
  expect(martin).toBeCloseTo(0.7 + 2 * Math.log(1 / 0.9) + 0.15, 6);
  const [a, b] = logitShares([you, martin]);
  const d = 1 + Math.exp(0.85) + Math.exp(martin);
  expect(a).toBeCloseTo(Math.exp(0.85) / d, 4);
  expect(b).toBeCloseTo(Math.exp(martin) / d, 4);
  const s = game({ rivals: [{ id: 'martin', district: 'tilleuls', priceIndex: 0.9, promoUntil: null, reputation: 55, shareHistory: [], lowMonths: 0, closedSince: null }] });
  expect(rivalScore(s, s.rivals[0], 'habitants')).toBeCloseTo(martin, 6);
});

test('un prix double divise la probabilité d\u2019achat de baguette par 2^1,6', () => {
  const s = game();
  const p1 = purchaseProbability(s, SEGMENTS.habitants, 'baguette', 1.2);
  const p2 = purchaseProbability(s, SEGMENTS.habitants, 'baguette', 2.4);
  expect(p1).toBeCloseTo(0.8, 6);
  expect(p2 / p1).toBeCloseTo(2 ** -1.6, 6);
});

test('10 baguettes pour des centaines de clients : 10 vendues, ruptures, satisfaction plus basse', () => {
  const short = sellDay(shopGame(tilleuls({ baguette: 10 })), 'b1', allDay(), half);
  expect(short.sales.baguette).toBe(10);
  expect(short.stockouts).toBeGreaterThan(0);
  const plenty = sellDay(shopGame(tilleuls({ baguette: 500, croissant: 200, cookie: 50, campagne: 50 })), 'b1', allDay(), half);
  expect(plenty.satisfaction).toBeGreaterThan(short.satisfaction);
  expect(plenty.revenue).toBeGreaterThan(0);
  expect(plenty.state.cash).toBeCloseTo(shopGame(tilleuls({})).cash + plenty.revenue, 2);
  expect(short.soldOutAt).toBe(0);
});

test('file d\u2019attente : les actifs (patience 1) partent avant les habitants (1,2)', () => {
  expect(queueLeavers(1.1, 1)).toBeCloseTo(1 - 1 / 1.1, 6);
  expect(queueLeavers(1.1, 1.2)).toBe(0);
  expect(queueLeavers(2, 1.2)).toBeCloseTo(0.4, 6);
  const r = sellDay(shopGame(tilleuls({ baguette: 500, croissant: 200 })), 'b1', [{ id: 'founder', level: 1, hours: [1, 1, 1, 1] }], half);
  expect(r.leftQueue).toBeGreaterThan(0);
  expect(r.served + r.leftQueue).toBe(r.customers);
});

test('capacité de service : vendeurs × 30 clients/h × heures × (0,8 + 0,1 × niveau) × caisse', () => {
  const shop = { ...tilleuls({}), equipment: { four: 'four_domestique' as const, caisse: 'caisse_rapide' as const } };
  expect(serviceCapacity(game(), shop, 0, [{ id: 'a', level: 2, hours: [4, 0, 0, 0] }])).toBeCloseTo(30 * 4 * 1 * 1.2, 6);
  expect(serviceCapacity(game(), shop, 1, [{ id: 'a', level: 2, hours: [4, 0, 0, 0] }])).toBe(0);
});

test('tous les créneaux fermés : aucun client, aucun NaN', () => {
  const shop = { ...tilleuls({ baguette: 50 }), slots: [false, false, false, false] as Shop['slots'] };
  const r = sellDay(shopGame(shop), 'b1', allDay(), half);
  expect(r.customers).toBe(0);
  expect(r.revenue).toBe(0);
  expect(Number.isNaN(r.satisfaction)).toBe(false);
  expect(r.state.shops[0].reputation).toBe(50);
});

test('personne pour vendre : les clients repartent, rien n\u2019est vendu', () => {
  const r = sellDay(shopGame(tilleuls({ baguette: 50 })), 'b1', [], half);
  expect(r.revenue).toBe(0);
  expect(r.leftQueue).toBe(r.customers);
});

test('la réputation se rapproche de 5 % de la satisfaction du jour', () => {
  const r = sellDay(shopGame(tilleuls({ baguette: 500, croissant: 200, cookie: 50, campagne: 50 })), 'b1', allDay(), half);
  expect(r.customers).toBeGreaterThanOrEqual(10);
  expect(r.state.shops[0].reputation).toBeCloseTo(50 + 0.05 * (r.satisfaction - 50), 6);
});

test('marketing : flyers dans le quartier et réseaux pour gourmets et étudiants', () => {
  const s = game({ effects: [{ kind: 'marketing', value: 0.3, until: 14, district: 'tilleuls' }], marketing: { panneau: [], reseaux: true, fidelite: false } });
  expect(marketingBonus(s, 'tilleuls', 'habitants')).toBeCloseTo(0.3, 6);
  expect(marketingBonus(s, 'tilleuls', 'gourmets')).toBeCloseTo(0.45, 6);
  expect(marketingBonus(s, 'centre', 'habitants')).toBe(0);
});
