import { accumulateRivals, monthlyRivals, recordShares, rivalsIn } from '../src/systems/rivals';
import type { RivalState } from '../src/core/types';
import { game } from './helpers/state';

const martin = (patch: Partial<RivalState> = {}): RivalState => ({ id: 'martin', district: 'tilleuls', priceIndex: 0.9, promoUntil: null, reputation: 55, shareHistory: [], lowMonths: 0, closedSince: null, ...patch });

test('part en baisse de 20 % : baisse de prix de 0,05 ou promotion', () => {
  const s = game({ day: 30, rivals: [martin({ shareHistory: [0.5] })] });
  const cut = monthlyRivals(recordShares(s, { martin: 0.4 }), () => 0.2);
  expect(cut.rivals[0].priceIndex).toBeCloseTo(0.85, 6);
  const promo = monthlyRivals(recordShares(s, { martin: 0.4 }), () => 0.8);
  expect(promo.rivals[0].promoUntil).toBe(44);
  expect(promo.rivals[0].priceIndex).toBe(0.9);
});

test('jamais sous 0,7 ; remonte de 0,03 en cas de hausse, au plus départ + 0,2', () => {
  const s = game({ day: 30, rivals: [martin({ priceIndex: 0.72, shareHistory: [0.5] })] });
  expect(monthlyRivals(recordShares(s, { martin: 0.3 }), () => 0.2).rivals[0].priceIndex).toBe(0.7);
  const up = game({ day: 30, rivals: [martin({ priceIndex: 1.09, shareHistory: [0.3] })] });
  expect(monthlyRivals(recordShares(up, { martin: 0.4 }), () => 0.2).rivals[0].priceIndex).toBeCloseTo(1.1, 6);
});

test('fermeture après 3 mois sous 5 % ; remplacé 6 mois plus tard une fois sur deux', () => {
  let s = game({ day: 30, rivals: [martin({ shareHistory: [0.04], lowMonths: 2 })] });
  s = monthlyRivals(recordShares(s, { martin: 0.03 }), () => 0.9);
  expect(s.rivals[0].closedSince).toBe(30);
  expect(rivalsIn(s, 'tilleuls')).toHaveLength(0);
  const later = monthlyRivals({ ...s, day: 30 + 182 }, () => 0.3);
  expect(later.rivals[0].closedSince).toBeNull();
  expect(later.rivals[0].priceIndex).toBe(0.9);
  const unlucky = monthlyRivals({ ...s, day: 30 + 182 }, () => 0.7);
  expect(unlucky.rivals[0].closedSince).toBe(212);
});

test('les ventes du mois s\u2019accumulent puis donnent la part de marché', () => {
  let s = game({ day: 30, rivals: [martin({ shareHistory: [0.3] })] });
  s = accumulateRivals(s, 'tilleuls', { martin: 40 }, 100);
  s = accumulateRivals(s, 'tilleuls', { martin: 20 }, 100);
  const after = monthlyRivals(s, () => 0.9);
  expect(after.rivals[0].shareHistory).toEqual([0.3, 0.3]);
  expect(after.rivals[0].monthCustomers).toBe(0);
});
