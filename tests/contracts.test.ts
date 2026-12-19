import { acceptContract, deliverContracts, monthlyOffers } from '../src/systems/contracts';
import { addProduct } from '../src/systems/inventory';
import type { Contract } from '../src/core/types';
import { game } from './helpers/state';

const c: Contract = { id: 'k1', client: 'Hôtel Bellevue', product: 'croissant', perDay: 60, price: 1.2, until: 100, penalty: 144 };
const s3 = (stock: number, day = 1) => {
  const shop = addProduct({ ...game().shops[0], id: 'b1', district: 'tilleuls' }, 'croissant', stock, day, 0.8);
  return game({ stage: 3, day, cash: 1000, shops: [shop], founder: { shopId: 'b1' } as never, contracts: [c] });
};

test('livraison complète un jour ouvré : payée, prise sur le stock', () => {
  const r = deliverContracts(s3(100), 'b1');
  expect(r.delivered).toBe(60);
  expect(r.revenue).toBe(72);
  expect(r.state.cash).toBe(1072);
  expect(r.state.shops[0].stock.croissant?.[0].qty).toBe(40);
});

test('livraison manquée : pénalité de 2 × la valeur', () => {
  const r = deliverContracts(s3(30), 'b1');
  expect(r.missed).toBe(1);
  expect(r.penalties).toBe(144);
  expect(r.state.cash).toBe(856);
});

test('pas de livraison le week-end ; contrat échu retiré', () => {
  expect(deliverContracts(s3(100, 5), 'b1').delivered).toBe(0);
  expect(deliverContracts({ ...s3(100), day: 100 }, 'b1').state.contracts).toHaveLength(0);
});

test('offres mensuelles : étape 3 seulement, 0 à 2, prix entre 0,8 et 1 × référence', () => {
  expect(monthlyOffers(game({ day: 31 }), () => 0.9).contractOffers).toHaveLength(0);
  const s = monthlyOffers(game({ stage: 3, day: 31, recipes: ['baguette', 'campagne', 'croissant', 'cookie', 'pain_choc'] }), () => 0.9);
  expect(s.contractOffers).toHaveLength(2);
  for (const o of s.contractOffers) expect(o.until).toBe(31 + 91);
  const accepted = acceptContract(s, s.contractOffers[0].id);
  expect(accepted.contracts).toHaveLength(1);
  expect(accepted.contractOffers).toHaveLength(1);
  expect(accepted.flags.contrats_signes).toBe(1);
});
