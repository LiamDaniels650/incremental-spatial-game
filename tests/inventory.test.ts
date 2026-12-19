import {
  addProduct, ageProducts, canOrder, consume, expireIngredients, ingredientQty, orderCost, placeOrder, productQty,
  receiveDeliveries, runStandingOrders, takeProduct, unitPrice,
} from '../src/systems/inventory';
import { PRODUCTS } from '../src/content';
import { marketStall } from '../src/core/state';
import { game } from './helpers/state';

test('grossiste: 50 kg de farine coûtent 45 € mais restent sous le minimum de 100 €', () => {
  const s = game({ cash: 1000 });
  expect(orderCost(s, 'grossiste', { farine: 50 })).toBe(45);
  expect(canOrder(s, 'grossiste', { farine: 50 })).toBe(false);
  expect(canOrder(s, 'grossiste', { farine: 120 })).toBe(true);
});

test('une commande au grossiste est payée tout de suite et livrée à j+2', () => {
  let s = placeOrder(game({ cash: 1000, day: 4 }), 'grossiste', { farine: 120 });
  expect(s.cash).toBe(892);
  expect(s.flags.commande_grossiste).toBe(1);
  s = receiveDeliveries({ ...s, day: 5 });
  expect(ingredientQty(s, 'farine')).toBe(0);
  s = receiveDeliveries({ ...s, day: 6 });
  expect(ingredientQty(s, 'farine')).toBe(120);
  expect(s.orders).toHaveLength(0);
});

test('supermarché: farine à 1,125 €/kg, livrée le jour même, coûte une heure au fondateur', () => {
  const s0 = game({ cash: 100 });
  expect(unitPrice(s0, 'supermarche', 'farine')).toBe(1.125);
  const s = receiveDeliveries(placeOrder(s0, 'supermarche', { farine: 10 }));
  expect(ingredientQty(s, 'farine')).toBe(10);
  expect(s.flags.supermarketHours).toBe(1);
});

test('la flambée de la farine multiplie son prix', () => {
  const s = game({ effects: [{ kind: 'ingredientPrice', ingredient: 'farine', value: 1.4, until: 60 }] });
  expect(unitPrice(s, 'grossiste', 'farine')).toBe(1.26);
  expect(unitPrice({ ...s, day: 60 }, 'grossiste', 'farine')).toBe(0.9);
});

test('fournisseurs bio et premium réservés à l\u2019étape 2', () => {
  expect(canOrder(game({ cash: 1000 }), 'minoterie', { farine: 60 })).toBe(false);
  expect(canOrder(game({ cash: 1000, stage: 2 }), 'minoterie', { farine: 60 })).toBe(true);
  expect(canOrder(game({ cash: 1000, stage: 2 }), 'minoterie', { beurre: 60 })).toBe(false);
});

test('la crème se périme après 7 jours, 14 avec une chambre froide', () => {
  let s = receiveDeliveries(placeOrder(game({ cash: 1000 }), 'supermarche', { creme: 5 }));
  expect(expireIngredients({ ...s, day: 6 }).state.ingredients.creme?.[0].qty).toBe(5);
  expect(expireIngredients({ ...s, day: 7 }).thrown.creme).toBe(5);
  const shop = { ...marketStall(), equipment: { ...marketStall().equipment, froid: 'chambre_froide' as const } };
  s = receiveDeliveries(placeOrder(game({ cash: 1000, shops: [shop] }), 'supermarche', { creme: 5 }));
  expect(s.ingredients.creme?.[0].expires).toBe(14);
});

test('consume prend le lot le plus ancien et refuse un manque', () => {
  const s = game({ ingredients: { farine: [{ qty: 3, expires: null, tier: 'standard' }, { qty: 10, expires: null, tier: 'bio' }] } });
  const after = consume(s, { farine: 5 });
  expect(after.ingredients.farine).toEqual([{ qty: 8, expires: null, tier: 'bio' }]);
  expect(() => consume(s, { farine: 14 })).toThrow();
});

test('commande permanente: sous 20 kg, recommande jusqu\u2019à 100', () => {
  const s = game({ cash: 1000, ingredients: { farine: [{ qty: 15, expires: null, tier: 'standard' }] }, standingOrders: [{ ingredient: 'farine', supplier: 'supermarche', min: 20, target: 100 }] });
  const after = runStandingOrders(s);
  expect(after.orders[0].items.farine).toBe(85);
  expect(runStandingOrders({ ...s, ingredients: { farine: [{ qty: 25, expires: null, tier: 'standard' }] } }).orders).toHaveLength(0);
});

test('commande permanente au grossiste: complétée jusqu\u2019au minimum de commande', () => {
  const s = game({ cash: 1000, ingredients: { farine: [{ qty: 15, expires: null, tier: 'standard' }] }, standingOrders: [{ ingredient: 'farine', supplier: 'grossiste', min: 20, target: 100 }] });
  expect(runStandingOrders(s).orders[0].items.farine).toBe(112);
});

test('commande permanente: rien si cela dépasse le découvert autorisé', () => {
  const s = game({ cash: -450, standingOrders: [{ ingredient: 'farine', supplier: 'grossiste', min: 20, target: 200 }] });
  expect(runStandingOrders(s).orders).toHaveLength(0);
});

test('durée de vie: croissants du jour 3 jetés le soir du jour 3, cookies gardés jusqu\u2019au jour 6', () => {
  let shop = addProduct(addProduct(marketStall(), 'croissant', 10, 3), 'cookie', 5, 3);
  const shelf = (p: keyof typeof PRODUCTS) => PRODUCTS[p].shelfLife;
  const d3 = ageProducts(shop, 3, shelf);
  expect(d3.thrown).toBe(10);
  expect(productQty(d3.shop, 'cookie')).toBe(5);
  shop = d3.shop;
  expect(productQty(ageProducts(shop, 5, shelf).shop, 'cookie')).toBe(5);
  expect(ageProducts(shop, 6, shelf).thrown).toBe(5);
});

test('takeProduct prend les plus vieux d\u2019abord et rend leurs âges', () => {
  const shop = addProduct(addProduct(marketStall(), 'cookie', 2, 1), 'cookie', 5, 3);
  const r = takeProduct(shop, 'cookie', 4, 4);
  expect(r.ages).toEqual([3, 3, 1, 1]);
  expect(productQty(r.shop, 'cookie')).toBe(3);
  expect(takeProduct(shop, 'cookie', 50, 4).ages).toHaveLength(7);
});
