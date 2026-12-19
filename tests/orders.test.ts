import { acceptOrder, declineOrder, fulfilOrders, rollCustomerOrder } from '../src/systems/orders';
import { addProduct } from '../src/systems/inventory';
import type { CustomerOrder } from '../src/core/types';
import { game } from './helpers/state';

const shop = { ...game().shops[0], id: 'b1', district: 'tilleuls' as const, reputation: 50 };
const s2 = (patch = {}) => game({ stage: 2, day: 10, cash: 100, shops: [shop], founder: { shopId: 'b1' } as never, recipes: ['baguette', 'campagne', 'croissant', 'cookie', 'tarte'], ...patch });
const order = (patch: Partial<CustomerOrder> = {}): CustomerOrder => ({ id: 'o1', client: 'Inès Garcia', product: 'tarte', qty: 2, due: 10, price: 20, ...patch });

test('pas de commande à l\u2019étape 1', () => {
  expect(rollCustomerOrder(game({ day: 10 }), () => 0.01).orderOffers).toHaveLength(0);
});

test('15 % de chances ; produit débloqué à forte valeur, retrait 2 à 6 jours plus tard', () => {
  expect(rollCustomerOrder(s2(), () => 0.5).orderOffers).toHaveLength(0);
  const s = rollCustomerOrder(s2(), () => 0.01);
  const o = s.orderOffers[0];
  expect(o.product).toBe('tarte');
  expect(o.qty).toBeGreaterThanOrEqual(1);
  expect(o.due).toBeGreaterThanOrEqual(12);
  expect(o.price).toBeGreaterThanOrEqual(19);
});

test('au plus 3 commandes en attente', () => {
  const full = s2({ customerOrders: [order({ id: 'a' }), order({ id: 'b' })], orderOffers: [order({ id: 'c' })] });
  expect(rollCustomerOrder(full, () => 0.01).orderOffers).toHaveLength(1);
});

test('accepter ou refuser', () => {
  const s = s2({ orderOffers: [order()] });
  expect(acceptOrder(s, 'o1').customerOrders).toHaveLength(1);
  expect(declineOrder(s, 'o1').orderOffers).toHaveLength(0);
});

test('commande honorée : payée, réputation +2 ; manquée : réputation −5', () => {
  const stocked = s2({ customerOrders: [order()], shops: [addProduct(shop, 'tarte', 3, 10, 0.8)] });
  const ok = fulfilOrders(stocked, 'b1');
  expect(ok.fulfilled).toBe(1);
  expect(ok.revenue).toBe(40);
  expect(ok.state.cash).toBe(140);
  expect(ok.state.shops[0].reputation).toBe(52);
  expect(ok.state.customerOrders).toHaveLength(0);
  const missed = fulfilOrders(s2({ customerOrders: [order()] }), 'b1');
  expect(missed.missed).toBe(1);
  expect(missed.state.shops[0].reputation).toBe(45);
  expect(missed.state.monthDraft.ordersMissed).toBe(1);
});

test('mariage manqué : pénalité 150 € et réputation −10 ; honoré : compté pour le succès', () => {
  const wedding = order({ product: 'gateau', qty: 4, price: 75, penalty: 150, repLoss: 10, wedding: true });
  const missed = fulfilOrders(s2({ customerOrders: [wedding] }), 'b1');
  expect(missed.state.cash).toBe(-50);
  expect(missed.state.shops[0].reputation).toBe(40);
  const done = fulfilOrders(s2({ customerOrders: [wedding], shops: [addProduct(shop, 'gateau', 4, 9, 0.9)] }), 'b1');
  expect(done.state.flags.mariages).toBe(1);
});
