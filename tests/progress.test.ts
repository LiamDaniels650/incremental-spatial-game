import { checkProgress, currentObjective, newlyEarned } from '../src/systems/progress';
import { OBJECTIVES } from '../src/content';
import { emptyMonth } from '../src/core/state';
import { dayOf } from '../src/core/calendar';
import type { DayReport, ShopReport } from '../src/core/types';
import { game } from './helpers/state';

const shopReport = (patch: Partial<ShopReport> = {}): ShopReport => ({ shopId: 'marche', customers: 30, served: 30, leftQueue: 0, stockouts: 0, sales: {}, revenue: 100, made: { baguette: 10 }, thrown: 0, limits: [], satisfaction: 70, share: 0.3, soldOutAt: null, bySegment: {}, qualitySold: 0.7, open: true, ...patch });
const report = (day: number, patch: Partial<DayReport> = {}, shop: Partial<ShopReport> = {}): DayReport => ({ day, weather: 'beau', byShop: [shopReport(shop)], revenue: 100, costs: 0, result: 100, cash: 0, founderEnergy: 80, alerts: [], reasons: [], ...patch });
const at = (index: number, patch: Parameters<typeof game>[0] = {}) => game({ objectiveIndex: index, ...patch });

test('mission 2 : premier jour de marché avec des ventes, 50 €', () => {
  const s = checkProgress(at(1, { cash: 100, stats: { marketDays: 1 } }), report(2));
  expect(s.objectiveIndex).toBe(2);
  expect(s.cash).toBe(150);
  expect(checkProgress(at(1, { cash: 100 }), report(2)).objectiveIndex).toBe(1);
});

test('une seule mission par jour', () => {
  const s = checkProgress(at(1, { cash: 100, stats: { marketDays: 1 }, flags: { marche_rentable: 1 } }), report(2));
  expect(s.objectiveIndex).toBe(2);
});

test('mission 9 : 1 000 € de chiffre d\u2019affaires le mois dernier', () => {
  expect(checkProgress(at(8, { months: [{ ...emptyMonth(0), revenue: 999 }] })).objectiveIndex).toBe(8);
  expect(checkProgress(at(8, { months: [{ ...emptyMonth(0), revenue: 1000 }] })).objectiveIndex).toBe(9);
});

test('mission 21 : 25 % de part dans le quartier de la boutique', () => {
  const s = at(20, { stage: 2, history: [report(40, {}, { shopId: 'b1', share: 0.26 })] });
  expect(checkProgress(s).objectiveIndex).toBe(21);
  expect(checkProgress({ ...s, history: [report(40, {}, { shopId: 'b1', share: 0.2 })] }).objectiveIndex).toBe(20);
});

test('zéro gaspi après 7 jours ouverts sans invendu', () => {
  let s = at(999);
  for (let d = 0; d < 6; d++) s = checkProgress(s, report(d));
  expect(s.achievements).not.toContain('zero_gaspi');
  s = checkProgress(s, report(5, {}, { open: false, thrown: 0 }));
  expect(s.achievements).not.toContain('zero_gaspi');
  s = checkProgress(s, report(6));
  expect(s.achievements).toContain('zero_gaspi');
  expect(checkProgress(at(999, { flags: { joursSansGaspi: 6 } }), report(6, {}, { thrown: 2 })).flags.joursSansGaspi).toBe(0);
});

test('burn-out et phénix', () => {
  expect(checkProgress(at(999, { stats: { burnouts: 1 } })).achievements).toContain('burnout');
  expect(checkProgress(at(999, { stage: 2 })).achievements).not.toContain('phenix');
  expect(checkProgress(at(999, { stage: 2, liquidations: 1 })).achievements).toContain('phenix');
});

test('Noël : 5 000 € entre le 18 et le 24 décembre', () => {
  let s = at(999);
  const d18 = dayOf(2027, 12, 17);
  s = checkProgress(s, report(d18, { revenue: 4000 }));
  for (let d = 18; d <= 24; d++) s = checkProgress(s, report(dayOf(2027, 12, d), { revenue: 700 }));
  expect(s.flags.noelMax).toBe(4900);
  expect(s.achievements).not.toContain('noel');
  s = checkProgress(s, report(dayOf(2027, 12, 25), { revenue: 9000 }));
  expect(s.achievements).not.toContain('noel');
  let t = at(999);
  for (let d = 18; d <= 24; d++) t = checkProgress(t, report(dayOf(2028, 12, d), { revenue: 750 }));
  expect(t.achievements).toContain('noel');
});

test('fin du journal : plus de mission, rien ne change', () => {
  const s = at(OBJECTIVES.length, { cash: 10 });
  expect(currentObjective(s)).toBeNull();
  expect(checkProgress(s).cash).toBe(10);
});

test('newlyEarned liste les succès gagnés', () => {
  expect(newlyEarned(at(999), { ...at(999), achievements: ['burnout'] })).toEqual(['burnout']);
});
