import {
  acceptSafeguard, applyCosts, borrow, canBorrow, canRaise, checkSolvency, dailyCosts, maxLoan, monthlyCosts, monthlyPayment,
  overdraftLimit, raiseFunds, repay, valuation, yearlyTax,
} from '../src/systems/finance';
import { emptyMonth } from '../src/core/state';
import type { MonthReport } from '../src/core/types';
import { game } from './helpers/state';

const month = (result: number): MonthReport => ({ ...emptyMonth(0), result, revenue: Math.max(0, result) * 3 });

test('mensualité d\u2019annuité : 50 000 € à 4,5 % sur 60 mois ≈ 932,12 €', () => {
  expect(monthlyPayment(50000, 0.045, 60)).toBe(932.15);
  expect(monthlyPayment(8000, 0, 36)).toBe(222.22);
});

test('prêt d\u2019honneur : une fois, à l\u2019étape 1 seulement', () => {
  const s = game();
  expect(maxLoan(s, 'pret_honneur')).toBe(8000);
  const after = borrow(s, 'pret_honneur', 8000);
  expect(after.cash).toBe(11000);
  expect(after.loans[0].monthly).toBe(222.22);
  expect(canBorrow(after, 'pret_honneur', 1000)).toBe(false);
  expect(canBorrow(game({ stage: 2 }), 'pret_honneur', 1000)).toBe(false);
});

test('prêt de création : 4 × la trésorerie, 80 000 au plus, au passage à l\u2019étape 2', () => {
  expect(maxLoan(game({ cash: 5000, stats: { marketDays: 10 } }), 'pret_creation')).toBe(20000);
  expect(maxLoan(game({ cash: 30000, stats: { marketDays: 10 } }), 'pret_creation')).toBe(80000);
  expect(maxLoan(game({ cash: 5000, stats: { marketDays: 2 } }), 'pret_creation')).toBe(0);
  expect(canBorrow(game({ cash: 5000, stats: { marketDays: 10 } }), 'pret_creation', 20001)).toBe(false);
});

test('prêt d\u2019équipement : si les 3 derniers mois sont rentables en moyenne', () => {
  expect(maxLoan(game({ stage: 2, months: [month(500), month(-200), month(100)] }), 'pret_equipement')).toBe(30000);
  expect(maxLoan(game({ stage: 2, months: [month(-500), month(-200), month(100)] }), 'pret_equipement')).toBe(0);
});

test('découvert : −600 € dépasse la limite de 500 € à l\u2019étape 1', () => {
  expect(overdraftLimit(game())).toBe(500);
  const s = checkSolvency(game({ cash: -600 }));
  expect(s.overdraftDays).toBe(1);
  expect(checkSolvency(game({ cash: -400, overdraftDays: 5 })).overdraftDays).toBe(0);
});

test('agios : 1 000 € de découvert coûtent 1000 × 0,12 / 365 par jour', () => {
  expect(dailyCosts(game({ cash: -1000 })).agios).toBeCloseTo(1000 * 0.12 / 365, 6);
  expect(dailyCosts(game({ cash: 10 })).agios).toBe(0);
});

test('30 jours au-delà du découvert : sauvegarde proposée, puis liquidation la seconde fois', () => {
  const base = borrow(game({ day: 40, shops: [{ ...game().shops[0], reputation: 60 }] }), 'pret_honneur', 8000);
  const s = checkSolvency({ ...base, cash: -900, overdraftDays: 29 });
  expect(s.event?.id).toBe('sauvegarde');
  const saved = acceptSafeguard(s);
  expect(saved.cash).toBe(0);
  expect(saved.event).toBeNull();
  expect(saved.overdraftDays).toBe(0);
  expect(saved.shops[0].reputation).toBe(45);
  expect(saved.loans[0].suspendedUntil).toBe(40 + 182);
  expect(saved.loans[0].surcharge).toBe(0.1);
  // pendant la suspension, rien n'est prélevé ; ensuite, mensualité + 10 %
  expect(monthlyCosts(saved).loans).toBe(0);
  expect(monthlyCosts({ ...saved, day: 300 }).loans).toBeCloseTo(222.22 * 1.1, 2);

  const again = checkSolvency({ ...saved, day: 100, cash: -900, overdraftDays: 29, founder: { ...saved.founder, skills: { ...saved.founder.skills, pain: { level: 4, xp: 3 } } }, achievements: ['premiere_vente'] });
  expect(again.stage).toBe(1);
  expect(again.cash).toBe(1000);
  expect(again.liquidations).toBe(1);
  expect(again.founder.skills.pain.level).toBe(4);
  expect(again.achievements).toEqual(['premiere_vente']);
  expect(again.loans).toEqual([]);
  expect(again.day).toBe(100);
  expect(again.event).toBeNull();
});

test('sortie de sauvegarde : le succès Rescapé devient possible', () => {
  const s = checkSolvency(game({ day: 300, safeguardUntil: 222, cash: 100 }));
  expect(s.flags.sauvegardeSortie).toBe(1);
  expect(s.safeguardUntil).toBeNull();
});

test('impôt du 1er janvier : 25 % d\u2019un résultat annuel positif, rien sinon', () => {
  const s = yearlyTax(game({ cash: 5000, yearResult: 8000 }));
  expect(s.cash).toBe(3000);
  expect(s.yearResult).toBe(0);
  expect(yearlyTax(game({ cash: 5000, yearResult: -300 })).cash).toBe(5000);
});

test('frais mensuels : loyer, assurance, mensualités, panneau ; le prêt diminue', () => {
  const shop = { ...game().shops[0], id: 'b1', district: 'tilleuls' as const };
  const s = game({ stage: 2, cash: 10000, shops: [shop], marketing: { panneau: ['b1'], reseaux: false, fidelite: false } });
  const withLoan = borrow({ ...s, months: [month(1000)] }, 'pret_equipement', 10000);
  const c = monthlyCosts(withLoan);
  expect(c.rent).toBe(1400);
  expect(c.insurance).toBe(60);
  expect(c.panneau).toBe(300);
  expect(c.loans).toBe(monthlyPayment(10000, 0.05, 48));
  const after = applyCosts(withLoan, 'month');
  expect(after.cash).toBeCloseTo(withLoan.cash - (1400 + 60 + 300 + c.loans), 2);
  expect(after.loans[0].remaining).toBeCloseTo(10000 - (c.loans - 10000 * 0.05 / 12), 2);
  expect(after.monthDraft.rent).toBe(1400);
});

test('remboursement anticipé', () => {
  const s = repay(borrow(game(), 'pret_honneur', 8000), 'pret_honneur');
  expect(s.loans).toEqual([]);
  expect(s.cash).toBe(3000);
});

test('valorisation = 36 × résultat mensuel moyen + trésorerie − dettes ; levée de fonds', () => {
  const s = game({ stage: 3, cash: 20000, months: [month(4000), month(5000), month(6000)] });
  expect(valuation(s)).toBe(36 * 5000 + 20000);
  expect(canRaise(s, 'angel')).toBe(true);
  expect(canRaise(s, 'fonds')).toBe(false);
  const r = raiseFunds(s, 'angel');
  expect(r.cash).toBe(20000 + 200000 * 0.15);
  expect(r.ownership).toBeCloseTo(0.85, 6);
  expect(canRaise(r, 'angel')).toBe(false);
});
