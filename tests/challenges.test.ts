import { newChallenge, settleChallenge, updateChallenge } from '../src/systems/challenges';
import { emptyMonth } from '../src/core/state';
import type { DayReport, GameState, MonthReport } from '../src/core/types';
import { game } from './helpers/state';

const month = (patch: Partial<MonthReport>): MonthReport => ({ ...emptyMonth(0), ...patch });
const pickTemplate = (s: GameState, id: string) => {
  for (let k = 0; k < 400; k++) {
    let i = 0;
    const rng = () => [k / 400, 0.3, 0.6, 0.1][i++ % 4];
    const c = newChallenge(s, rng).challenge;
    if (c?.template === id) return c;
  }
  throw new Error(`template ${id} introuvable`);
};
const dayReport = { day: 40, weather: 'beau', byShop: [], revenue: 0, costs: 0, result: 0, cash: 0, founderEnergy: 80, alerts: [], reasons: [] } as DayReport;

test('pas de défi avant le premier mois complet', () => {
  expect(newChallenge(game({ day: 31 }), () => 0.1).challenge).toBeNull();
});

test('volume : 1,3 × les ventes du mois dernier (au moins 100), payé en cas de réussite', () => {
  const s = game({ day: 31, months: [month({ sales: { croissant: 200 }, revenue: 2000 })] });
  const c = pickTemplate(s, 'volume');
  expect(c.product).toBe('croissant');
  expect(c.target).toBe(260);
  expect(c.reward.cash).toBe(15 * 1.3 * 10);
  expect(c.text).toMatch(/260 croissants/);
  const small = pickTemplate(game({ day: 31, months: [month({ sales: { croissant: 20 } })] }), 'volume');
  expect(small.target).toBe(100);
  const won = settleChallenge({ ...s, cash: 0, challenge: c, months: [...s.months, month({ sales: { croissant: 270 } })] });
  expect(won.cash).toBe(195);
  expect(won.flags.challengesWon).toBe(1);
  expect(won.challenge).toBeNull();
  const lost = settleChallenge({ ...s, cash: 0, challenge: c, months: [...s.months, month({ sales: { croissant: 250 } })] });
  expect(lost.cash).toBe(0);
  expect(lost.flags.challengesWon ?? 0).toBe(0);
});

test('gaspi : réussi sous 3 % de jetés à la fin du mois, raté au-delà', () => {
  const s = game({ day: 31, months: [month({ produced: 1000, thrown: 100 })] });
  const c = pickTemplate(s, 'gaspi');
  expect(settleChallenge({ ...s, cash: 0, challenge: c, months: [...s.months, month({ produced: 1000, thrown: 31 })] }).cash).toBe(0);
  expect(settleChallenge({ ...s, cash: 0, challenge: c, months: [...s.months, month({ produced: 1000, thrown: 30 })] }).cash).toBe(300);
  const live = updateChallenge({ ...s, challenge: c, monthDraft: { ...s.monthDraft, produced: 200, thrown: 10 } }, dayReport);
  expect(live.challenge!.progress).toBeCloseTo(0.05, 6);
});

test('équipe : raté dès qu\u2019un jour passe sous 70 de moral moyen (étape 2)', () => {
  const e = { id: 'e', firstName: 'A', lastName: 'B', role: 'vendeur' as const, level: 1, xp: 0, speed: 1, traits: [], salary: 1700, morale: 75, shopId: 'b', restDays: [6, 0] as [number, number], hiredDay: 0, sickUntil: null, leavingDay: null, raiseRequested: false, lastRaiseDay: 0 };
  const s = game({ day: 31, stage: 2, staff: [e], months: [month({ revenue: 100 })] });
  const c = pickTemplate(s, 'equipe');
  const ok = updateChallenge({ ...s, challenge: c }, dayReport);
  expect(ok.challenge!.failed).toBe(false);
  const ko = updateChallenge({ ...s, challenge: c, staff: [{ ...e, morale: 60 }] }, dayReport);
  expect(ko.challenge!.failed).toBe(true);
  expect(updateChallenge({ ...ko, staff: [e] }, dayReport).challenge!.failed).toBe(true);
});

test('défis réservés à l\u2019étape 2 absents à l\u2019étape 1', () => {
  const s = game({ day: 31, months: [month({ sales: { baguette: 300 }, revenue: 500 })] });
  for (let k = 0; k < 50; k++) {
    const c = newChallenge(s, () => k / 50).challenge;
    expect(['equipe', 'ponctualite']).not.toContain(c?.template);
  }
});
