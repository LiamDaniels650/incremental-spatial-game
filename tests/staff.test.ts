import { answerRaise, dailyWages, fire, generateCandidates, hire, present, sellersFor, updateStaff, workersFor } from '../src/systems/staff';
import type { Employee, GameState } from '../src/core/types';
import { game } from './helpers/state';

const emp = (patch: Partial<Employee> = {}): Employee => ({
  id: 'e1', firstName: 'Léa', lastName: 'Martin', role: 'vendeur', level: 1, xp: 0, speed: 1, traits: [], salary: 1700, morale: 70,
  shopId: 'b1', restDays: [6, 0], hiredDay: 0, sickUntil: null, leavingDay: null, raiseRequested: false, lastRaiseDay: 0, ...patch,
});
const shop = { ...game().shops[0], id: 'b1', district: 'tilleuls' as const, slots: [true, true, true, true] as [boolean, boolean, boolean, boolean], openDays: [true, true, true, true, true, true, true] };
const withStaff = (staff: Employee[], patch: Partial<GameState> = {}) => game({ stage: 2, shops: [shop], staff, founder: { shopId: 'b1' } as never, ...patch });
const seq = (...xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]; };

test('moral 20 : 1 % de chances de démission par jour, préavis de 14 jours', () => {
  const s = updateStaff(withStaff([emp({ morale: 20 })], { day: 3 }), {}, () => 0.005);
  expect(s.staff[0].leavingDay).toBe(17);
  expect(updateStaff(withStaff([emp({ morale: 20 })], { day: 3 }), {}, () => 0.011).staff[0].leavingDay).toBeNull();
});

test('un employé loyal ne descend jamais sous 40 de moral', () => {
  const s = updateStaff(withStaff([emp({ morale: 41, traits: ['loyal'] })], { day: 3 }), { e1: 12 }, () => 0.9);
  expect(s.staff[0].morale).toBe(40);
});

test('heures supplémentaires : −2 de moral par heure ; sinon +0,5 jusqu\u2019à 80', () => {
  expect(updateStaff(withStaff([emp()], { day: 3 }), { e1: 9 }, () => 0.9).staff[0].morale).toBe(66);
  expect(updateStaff(withStaff([emp()], { day: 3 }), { e1: 7 }, () => 0.9).staff[0].morale).toBe(70.5);
  expect(updateStaff(withStaff([emp({ morale: 80 })], { day: 3 }), { e1: 7 }, () => 0.9).staff[0].morale).toBe(80);
});

test('un employé fiable n\u2019est jamais malade ; les autres à 0,3 % par jour', () => {
  expect(updateStaff(withStaff([emp({ traits: ['fiable'] })], { day: 3 }), {}, () => 0.001).staff[0].sickUntil).toBeNull();
  const sick = updateStaff(withStaff([emp()], { day: 3 }), {}, seq(0.001, 0.5, 0.9));
  expect(sick.staff[0].sickUntil).toBeGreaterThan(3);
  expect(present(sick, 'b1', 4)).toHaveLength(0);
});

test('salaire journalier d\u2019un vendeur niveau 1 : 1 700 × 1,45 / 30', () => {
  expect(dailyWages(withStaff([emp()]))).toBeCloseTo(1700 * 1.45 / 30, 6);
  expect(dailyWages(withStaff([emp()]), { e1: 9 })).toBeCloseTo(1700 * 1.45 / 30 + 2 * (1700 / (35 * 52 / 12)) * 1.25 * 1.45, 6);
});

test('licenciement gratuit pendant l\u2019essai, un mois de salaire ensuite', () => {
  const s = withStaff([emp()], { cash: 5000 });
  expect(fire({ ...s, day: 10 }, 'e1').cash).toBe(5000);
  const later = fire({ ...s, day: 40 }, 'e1');
  expect(later.cash).toBe(3300);
  expect(later.staff).toHaveLength(0);
});

test('candidats : quatre, le lundi, à partir de l\u2019étape 2', () => {
  expect(generateCandidates(withStaff([], { day: 7 }), () => 0.3)).toHaveLength(4);
  expect(generateCandidates(withStaff([], { day: 8 }), () => 0.3)).toHaveLength(0);
  expect(generateCandidates(game({ day: 7 }), () => 0.3)).toHaveLength(0);
  const c = generateCandidates(withStaff([], { day: 7 }), () => 0.3)[0];
  expect(c.expires).toBe(14);
  expect(c.speed).toBeGreaterThanOrEqual(0.8);
});

test('embaucher puis répondre à une demande d\u2019augmentation', () => {
  const base = withStaff([], { day: 7 });
  const s = { ...base, candidates: generateCandidates(base, () => 0.3) };
  const hired = hire(s, s.candidates[0].id, 'b1');
  expect(hired.staff).toHaveLength(1);
  expect(hired.candidates).toHaveLength(3);
  expect(hired.staff[0].morale).toBe(70);
  const asking = { ...hired, staff: [{ ...hired.staff[0], level: 2, raiseRequested: true }] };
  const yes = answerRaise(asking, asking.staff[0].id, true);
  expect(yes.staff[0].morale).toBe(78);
  expect(answerRaise(asking, asking.staff[0].id, false).staff[0].morale).toBe(60);
});

test('passage de niveau à 400 × niveau points : demande d\u2019augmentation', () => {
  expect(updateStaff(withStaff([emp({ xp: 59 })], { day: 3 }), { e1: 7 }, () => 0.9).staff[0].level).toBe(1);
  const s = updateStaff(withStaff([emp({ xp: 399 })], { day: 3 }), { e1: 7 }, () => 0.9);
  expect(s.staff[0].level).toBe(2);
  expect(s.staff[0].raiseRequested).toBe(true);
  expect(s.flags.promotions).toBe(1);
});

test('départ effectif le jour prévu', () => {
  expect(updateStaff(withStaff([emp({ leavingDay: 5 })], { day: 5 }), {}, () => 0.9).staff).toHaveLength(0);
});

test('producteurs et vendeurs présents', () => {
  const s = withStaff([emp(), emp({ id: 'e2', role: 'boulanger', level: 3, traits: ['rapide'], salary: 2100 }), emp({ id: 'e3', role: 'boulanger', restDays: [1, 2] })], { day: 1 });
  const workers = workersFor(s, 'b1');
  expect(workers.map(w => w.id)).toEqual(['e2']);
  expect(workers[0].minutes).toBe(420);
  expect(workers[0].speed).toBeCloseTo(1.15, 6);
  const sellers = sellersFor(s, 'b1', 0);
  expect(sellers.map(v => v.id)).toEqual(['e1']);
  expect(sellers[0].hours.reduce((a, h) => a + h, 0)).toBe(7);
});

test('le fondateur en burn-out, seul : aucun producteur', () => {
  const s = game({ day: 3, founder: { burnoutUntil: 9, energy: 0 } });
  expect(workersFor(s, 'marche')).toEqual([]);
});
