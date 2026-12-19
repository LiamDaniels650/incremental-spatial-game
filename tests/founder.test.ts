import { autoHours, founderWorker, updateFounder } from '../src/systems/founder';
import { game } from './helpers/state';

const work = (h: number) => ({ production: h, sales: 0, admin: 0 });

test('énergie : 12 h → −24, 4 h → +5 (plafonné à 100), repos → +15', () => {
  const s = game({ founder: { energy: 80 } });
  expect(updateFounder(s, work(12)).founder.energy).toBe(56);
  expect(updateFounder(s, work(4)).founder.energy).toBe(85);
  expect(updateFounder(s, work(0)).founder.energy).toBe(95);
  expect(updateFounder(game(), work(4)).founder.energy).toBe(100);
});

test('à partir du 7e jour consécutif : −3 de plus', () => {
  const s = game({ founder: { energy: 80, consecutiveDays: 6 } });
  const after = updateFounder(s, work(4));
  expect(after.founder.consecutiveDays).toBe(7);
  expect(after.founder.energy).toBe(82);
  expect(updateFounder(after, work(0)).founder.consecutiveDays).toBe(0);
});

test('énergie à 0 : burn-out 7 jours, plus de travail, puis énergie 50', () => {
  const s = updateFounder(game({ day: 10, founder: { energy: 10 } }), work(14));
  expect(s.founder.energy).toBe(0);
  expect(s.founder.burnoutUntil).toBe(17);
  expect(s.stats.burnouts).toBe(1);
  expect(founderWorker({ ...s, day: 12 }, work(8))).toBeNull();
  expect(autoHours({ ...s, day: 12 })).toEqual({ production: 0, sales: 0, admin: 0 });
  const back = updateFounder({ ...s, day: 17 }, work(0));
  expect(back.founder.burnoutUntil).toBeNull();
  expect(back.founder.energy).toBe(50);
});

test('vitesse réduite sous 30 d\u2019énergie', () => {
  const w = founderWorker(game({ founder: { energy: 15 } }), work(5))!;
  expect(w.minutes).toBe(300);
  expect(w.speed).toBeCloseTo(0.8, 6);
});

test('80 heures de pain font passer le fondateur du niveau 2 au niveau 3', () => {
  const s = game({ founder: { skills: { pain: { level: 2, xp: 80 } } } as never });
  const after = updateFounder(s, work(0));
  expect(after.founder.skills.pain).toEqual({ level: 3, xp: 0 });
});

test('heures de vente et de gestion donnent de l\u2019expérience', () => {
  const after = updateFounder(game(), { production: 0, sales: 3, admin: 2 });
  expect(after.founder.skills.vente.xp).toBe(3);
  expect(after.founder.skills.gestion.xp).toBe(2);
});

test('répartition automatique : vente sur les créneaux ouverts, jamais plus de 14 h', () => {
  const market = game({ day: 2, shops: [{ ...game().shops[0], plan: { baguette: 2000 } }] });
  const h = autoHours(market);
  expect(h.sales).toBe(7);
  expect(h.production + h.sales + h.admin).toBeLessThanOrEqual(14);
  expect(h.admin).toBeCloseTo(0.5, 6);
});

test('jour sans boutique ouverte : la gestion attend, c\u2019est un jour de repos', () => {
  expect(autoHours(game({ day: 0 }))).toEqual({ production: 0, sales: 0, admin: 0 });
  expect(autoHours(game({ day: 0, adminBacklog: 12 })).admin).toBeCloseTo(12.5, 6);
});
