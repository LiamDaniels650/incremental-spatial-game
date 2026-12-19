import { eventChoices, resolveEvent, rollEvent } from '../src/systems/events';
import { EVENTS } from '../src/content';
import type { GameState } from '../src/core/types';
import { game } from './helpers/state';

const seq = (...xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]; };

test('à l\u2019étape 1, seuls les événements d\u2019étape 1', () => {
  for (let k = 0; k < 50; k++) {
    const s = rollEvent(game({ day: 10 + k * 5, lastEventDay: -100 }), seq(0.01, k / 50));
    if (s.event) expect(EVENTS.find(e => e.id === s.event!.id)!.stage).toBe(1);
  }
});

test('12 % de chances, jamais deux événements à moins de 4 jours, jamais par-dessus un autre', () => {
  expect(rollEvent(game({ day: 10 }), () => 0.5).event).toBeNull();
  const s = rollEvent(game({ day: 10, stage: 2 }), () => 0.05);
  expect(s.event).not.toBeNull();
  expect(s.lastEventDay).toBe(10);
  expect(rollEvent({ ...s, event: null, day: 13 }, () => 0.05).event).toBeNull();
  expect(rollEvent({ ...s, event: null, day: 14 }, () => 0.05).event).not.toBeNull();
  expect(rollEvent({ ...s, day: 20 }, () => 0.05).event).toBe(s.event);
});

const stage2 = (patch: Partial<GameState> = {}) => game({ stage: 2, cash: 1000, shops: [{ ...game().shops[0], id: 'b1', district: 'tilleuls' }], founder: { shopId: 'b1' } as never, ...patch });

test('travaux : demander une indemnité rapporte 800 € et visiteurs ×0,7 pendant 14 jours', () => {
  const s = resolveEvent({ ...stage2({ day: 20 }), event: { id: 'travaux' } }, 0, () => 0.5);
  expect(s.cash).toBe(1800);
  expect(s.event).toBeNull();
  expect(s.effects).toContainEqual(expect.objectContaining({ kind: 'visitors', value: 0.7, from: 20, until: 34, shopId: 'b1' }));
});

test('hygiène : 500 € d\u2019amende sans chambre froide et plus de 3 produits jetés hier', () => {
  const report = (thrown: number) => ({ day: 19, weather: 'beau', byShop: [{ thrown } as never], revenue: 0, costs: 0, result: 0, cash: 0, founderEnergy: 100, alerts: [], reasons: [] });
  expect(resolveEvent({ ...stage2({ history: [report(5)] }), event: { id: 'hygiene' } }, 0, () => 0.5).cash).toBe(500);
  expect(resolveEvent({ ...stage2({ history: [report(2)] }), event: { id: 'hygiene' } }, 0, () => 0.5).cash).toBe(1000);
  const cold = stage2({ history: [report(5)] });
  cold.shops[0].equipment = { ...cold.shops[0].equipment, froid: 'chambre_froide' };
  expect(resolveEvent({ ...cold, event: { id: 'hygiene' } }, 0, () => 0.5).cash).toBe(1000);
});

test('un choix trop cher reste possible mais prévient du découvert', () => {
  const s = { ...stage2({ cash: 100 }), event: { id: 'panne_four' } };
  const choices = eventChoices(s);
  expect(choices[0].detail).toMatch(/découvert/);
  expect(choices[1].detail).not.toMatch(/découvert/);
  expect(resolveEvent(s, 0, () => 0.5).cash).toBe(-500);
});

test('événements internes : sauvegarde, augmentation, démission', () => {
  const save = { ...stage2({ cash: -4000 }), event: { id: 'sauvegarde' } };
  expect(eventChoices(save)).toHaveLength(2);
  expect(resolveEvent(save, 0, () => 0.5).safeguards).toBe(1);
  const e = { id: 'e1', firstName: 'Léa', lastName: 'Roux', role: 'vendeur' as const, level: 2, xp: 0, speed: 1, traits: [], salary: 1700, morale: 70, shopId: 'b1', restDays: [6, 0] as [number, number], hiredDay: 0, sickUntil: null, leavingDay: 30, raiseRequested: true, lastRaiseDay: 0 };
  const raise = { ...stage2({ staff: [e] }), event: { id: 'raise_request', data: { employee: 'e1' } } };
  expect(resolveEvent(raise, 0, () => 0.5).staff[0].salary).toBe(1800);
  const quit = { ...stage2({ staff: [e] }), event: { id: 'resignation_notice', data: { employee: 'e1' } } };
  const kept = resolveEvent(quit, 0, () => 0.5);
  expect(kept.staff[0].leavingDay).toBeNull();
  expect(kept.staff[0].salary).toBe(1870);
  expect(resolveEvent(quit, 1, () => 0.5).staff[0].leavingDay).toBe(30);
});
