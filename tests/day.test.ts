import { advanceUntil, resolveDay, suggestedPlan } from '../src/systems/day';
import { newGame } from '../src/core/state';
import type { Employee, GameState, Lot, Shop } from '../src/core/types';
import { game } from './helpers/state';

const lots = (qty: number): Lot[] => [{ qty, expires: null, tier: 'standard' }];
const pantry = { farine: lots(500), levure: lots(20), beurre: lots(50), sucre: lots(50), oeufs: lots(500), lait: lots(50), chocolat: lots(20) };
const quiet = { lastEventDay: 100000 };

function marketGame(): GameState {
  const s = newGame(1);
  return { ...s, ...quiet, objectiveIndex: 999, ingredients: pantry, shops: [{ ...s.shops[0], plan: { baguette: 60, croissant: 30 } }] };
}

const shop = (id: string, district: Shop['district'], patch: Partial<Shop> = {}): Shop => ({
  id, district, slots: [true, true, true, true], openDays: [true, true, true, true, true, true, true], equipment: { four: 'four_sole' }, stock: {}, plan: {},
  reputation: 50, loyalty: 0, managerId: null, deposit: 0, serviceBoost: 1, ...patch,
});
const emp = (id: string, role: Employee['role'], shopId: string, level = 2): Employee => ({
  id, firstName: 'A', lastName: id, role, level, xp: 0, speed: 1, traits: [], salary: 2000, morale: 70, shopId, restDays: [6, 0],
  hiredDay: 0, sickUntil: null, leavingDay: null, raiseRequested: false, lastRaiseDay: 0,
});

test('étal : ventes seulement le mercredi, un jour de marché compté', () => {
  let s = marketGame();
  const reports = [];
  for (let i = 0; i < 3; i++) { const r = resolveDay(s); s = r.state; reports.push(r.report); }
  expect(reports[0].revenue).toBe(0);
  expect(reports[1].revenue).toBe(0);
  expect(reports[2].revenue).toBeGreaterThan(0);
  expect(reports[2].byShop[0].made.baguette).toBeGreaterThan(0);
  expect(s.stats.marketDays).toBe(1);
  expect(s.day).toBe(3);
  expect(s.history).toHaveLength(3);
  expect(s.cash).toBeLessThan(3000 + reports[2].revenue);
});

test('un événement en attente bloque la journée', () => {
  const s = { ...marketGame(), event: { id: 'voisine' } };
  const r = resolveDay(s);
  expect(r.state).toBe(s);
  expect(r.report.alerts[0].blocking).toBe(true);
});

test('advanceUntil(lundi) : 5 jours depuis mercredi, ou arrêt sur un événement', () => {
  let found = { full: false, stopped: false };
  for (let seed = 1; seed < 300 && !(found.full && found.stopped); seed++) {
    const s0 = { ...newGame(seed), day: 2, objectiveIndex: 999, ingredients: pantry };
    const r = advanceUntil(s0, 'monday');
    if (r.state.event) {
      found.stopped = true;
      expect(r.reports.length).toBeLessThan(5);
      expect(r.stoppedBy?.blocking).toBe(true);
      expect(advanceUntil(r.state, 'monday').reports).toHaveLength(0);
    } else if (!r.stoppedBy) {
      found.full = true;
      expect(r.reports).toHaveLength(5);
      expect(r.state.day).toBe(7);
    }
  }
  expect(found).toEqual({ full: true, stopped: true });
});

test('30 jours sans plan ni vente à l\u2019étape 2 : le loyer pousse au découvert, sans erreur', () => {
  let s = game({ ...quiet, stage: 2, day: 10, cash: 500, shops: [shop('b1', 'tilleuls')], founder: { shopId: 'b1' } as never, monthDraft: { year: 2027, month: 3 } as never });
  for (let i = 0; i < 30; i++) s = resolveDay(s).state;
  expect(s.cash).toBeLessThan(0);
  expect(s.months).toHaveLength(1);
  expect(s.months[0].rent).toBe(0);
  expect(s.monthDraft.rent).toBe(1400);
  expect(Number.isFinite(s.cash)).toBe(true);
});

test('fondateur en burn-out seul à l\u2019étape 1 : 7 jours, rien vendu, droits de place payés', () => {
  let s: GameState = { ...marketGame(), founder: { ...marketGame().founder, energy: 0, burnoutUntil: 7 } };
  let revenue = 0;
  const cash0 = s.cash;
  for (let i = 0; i < 7; i++) { const r = resolveDay(s); s = r.state; revenue += r.report.revenue; }
  expect(revenue).toBe(0);
  expect(s.cash).toBeCloseTo(cash0 - 50, 2);
  expect(s.history[2].reasons.join(' ')).toMatch(/burn-out/i);
  const back = resolveDay(s).state;
  expect(back.founder.energy).toBe(50);
});

test('après une liquidation, la journée suivante se joue normalement', () => {
  const s = game({ ...quiet, day: 40, cash: -2000, overdraftDays: 29, safeguards: 1 });
  const r = resolveDay(s);
  expect(r.state.liquidations).toBe(1);
  expect(r.state.cash).toBeGreaterThan(900);
  expect(() => resolveDay(r.state)).not.toThrow();
  expect(resolveDay(r.state).state.day).toBe(r.state.day + 1);
});

test('les ruptures dominent : la raison parle de rupture', () => {
  const s = game({ ...quiet, stage: 2, day: 5, shops: [shop('b1', 'tilleuls', { plan: { baguette: 5 } })], ingredients: pantry, founder: { shopId: 'b1', hours: { production: 3, sales: 9, admin: 1 } } as never });
  const r = resolveDay(s);
  expect(r.report.byShop[0].stockouts).toBeGreaterThan(0);
  expect(r.report.reasons.join(' ')).toMatch(/rupture/i);
});

test('3 boutiques, 20 employés et un laboratoire : moins de 50 ms par jour', () => {
  const shops = [shop('b1', 'tilleuls'), shop('b2', 'centre'), shop('b3', 'gare')];
  const staff: Employee[] = [];
  for (let i = 0; i < 6; i++) staff.push(emp(`l${i}`, i % 2 ? 'patissier' : 'boulanger', 'lab'));
  for (let i = 0; i < 2; i++) staff.push(emp(`d${i}`, 'livreur', 'lab'));
  for (const sh of shops) for (let i = 0; i < 4; i++) staff.push(emp(`${sh.id}v${i}`, 'vendeur', sh.id));
  const big = Object.fromEntries(Object.entries(pantry).map(([k]) => [k, lots(100000)]));
  let s = game({
    ...quiet, stage: 3, day: 3, cash: 500000, shops: shops.map(sh => ({ ...sh, plan: { baguette: 400, croissant: 200, cookie: 80, campagne: 60, pain_choc: 150 } })), staff,
    lab: { equipment: { four: 'four_rotatif', petrin: 'petrin_batteur' }, plan: { baguette: 1200, croissant: 600, cookie: 240, campagne: 180, pain_choc: 450 } },
    ingredients: big, recipes: ['baguette', 'campagne', 'croissant', 'cookie', 'pain_choc'], founder: { shopId: 'lab' } as never,
    rivals: [{ id: 'martin', district: 'tilleuls', priceIndex: 0.9, promoUntil: null, reputation: 55, shareHistory: [], lowMonths: 0, closedSince: null }],
  });
  const t0 = performance.now();
  let revenue = 0;
  for (let i = 0; i < 30; i++) { const r = resolveDay(s); s = r.state; revenue += r.report.revenue; }
  expect((performance.now() - t0) / 30).toBeLessThan(50);
  expect(revenue).toBeGreaterThan(0);
});

test('plan suggéré : moyenne du même jour sur deux semaines × 1,1', () => {
  const report = (day: number, n: number) => ({ day, weather: 'beau', byShop: [{ shopId: 'b1', sales: { baguette: n } } as never], revenue: 0, costs: 0, result: 0, cash: 0, founderEnergy: 100, alerts: [], reasons: [] });
  const s = game({ stage: 2, day: 21, shops: [shop('b1', 'tilleuls', { equipment: { four: 'four_sole', logiciel: 'logiciel' }, plan: { baguette: 10 } })], history: [report(7, 100), report(10, 999), report(14, 120)] });
  expect(suggestedPlan(s, 'b1')).toEqual({ baguette: 121 });
  expect(suggestedPlan({ ...s, shops: [shop('b1', 'tilleuls', { plan: { baguette: 10 } })] }, 'b1')).toEqual({ baguette: 10 });
});
