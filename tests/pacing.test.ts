// Rythme du jalon 1 : une partie prudente gagne vite, grandit en mois et ne fait pas faillite ; une partie imprudente coule.
import { describe, expect, test } from 'vitest';
import { runBot } from '../src/sim/bot';

describe.each([1, 2])('bot prudent, graine %i, deux ans', seed => {
  const r = runBot(730, 'careful', seed);
  test('premier jour bénéficiaire au plus tard le jour 7', () => expect(r.milestones.firstProfit).toBeLessThanOrEqual(7));
  test('boutique (étape 2) entre le jour 30 et le jour 92', () => {
    expect(r.milestones.stage2).toBeGreaterThanOrEqual(30);
    expect(r.milestones.stage2).toBeLessThanOrEqual(92);
  });
  test('société (étape 3) entre le jour 365 et le jour 730', () => {
    expect(r.milestones.stage3).toBeGreaterThanOrEqual(365);
    expect(r.milestones.stage3).toBeLessThanOrEqual(730);
  });
  test('jamais de sauvegarde ni de liquidation', () => expect(r.bankrupt).toBe(false));
});

test('bot imprudent (graine 1, un an) : sauvegarde ou liquidation', () => {
  const r = runBot(365, 'reckless', 1);
  expect(r.bankrupt).toBe(true);
  expect(r.milestones.safeguard ?? r.milestones.liquidation).toBeDefined();
});
