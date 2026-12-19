import { plansGain, canRefound, refound, nextRefoundationUnlock, upgradeCost, buyUpgrade, canBuyUpgrade } from '../src/systems/refoundation';
import { isModuleUnlocked } from '../src/systems/unlocks';
import { D } from '../src/core/decimal';
import type { GameState } from '../src/core/types';
import { game } from './helpers/state';

const withMetal = (s: GameState, metal: number): GameState => ({ ...s, stats: { ...s.stats, producedRun: { ...s.stats.producedRun, metal: D(metal) } } });

test('gain de plans', () => {
  expect(plansGain(withMetal(game(), 1e7)).toNumber()).toBe(10);
  expect(plansGain(withMetal(game(), 1e9)).toNumber()).toBe(Math.floor(10 * 100 ** 0.4));
  expect(plansGain(game()).toNumber()).toBe(0);
});

test('impossible sans ere_station ou sans gain', () => {
  expect(canRefound(withMetal(game(), 1e7))).toBe(false);
  expect(canRefound(game({ research: ['ere_station'] }))).toBe(false);
  const s = withMetal(game({ research: ['ere_station'] }), 1e7);
  expect(canRefound(s)).toBe(true);
  const poor = game();
  expect(refound(poor, 0)).toBe(poor);
});

test('refondation : reset et conservation', () => {
  let s = withMetal(game({ bays: { 4: ['command', 1], 0: ['drill', 30] }, research: ['ere_station', 'raffinage'], res: { ore: 1e9 }, size: 5 }), 1e7);
  s = { ...s, achievements: ['minerai_1'], objectiveIndex: 12, stats: { ...s.stats, eventsResolved: 7 },
    prestige: { ...s.prestige, plans: D(3), plansEver: D(3), upgrades: { archives: 1 } } };
  const n = refound(s, 777);
  expect(n.prestige.plans.toNumber()).toBe(13);
  expect(n.prestige.plansEver.toNumber()).toBe(13);
  expect(n.prestige.refoundations).toBe(1);
  expect(n.prestige.upgrades).toEqual({ archives: 1 });
  expect(n.resources.ore.toNumber()).toBe(30);
  expect(n.grid.size).toBe(3);
  expect(n.grid.bays.filter(Boolean)).toHaveLength(1);
  expect(n.research).toEqual([]);
  expect(n.achievements).toEqual(['minerai_1']);
  expect(n.objectiveIndex).toBe(12);
  expect(n.stats.eventsResolved).toBe(7);
  expect(n.stats.producedRun.metal.toNumber()).toBe(0);
  expect(n.lastTick).toBe(777);
  expect(n.seed).not.toBe(s.seed);
  expect(isModuleUnlocked(n, 'ice')).toBe(true);
});

test('prochaine nouveauté', () => {
  expect(nextRefoundationUnlock(game())).toMatch(/Extracteur de glace/);
  expect(nextRefoundationUnlock(game({ refoundations: 6 }))).toMatch(/Convoi/);
  expect(nextRefoundationUnlock(game({ refoundations: 10 }))).toBeNull();
});

test('amélioration Efficacité : 3, 6, 12', () => {
  const s = game();
  expect(upgradeCost(s, 'efficacite')).toBe(3);
  const rich = { ...s, prestige: { ...s.prestige, plans: D(100) } };
  const a = buyUpgrade(rich, 'efficacite');
  expect(a.prestige.upgrades.efficacite).toBe(1);
  expect(a.prestige.plans.toNumber()).toBe(97);
  expect(upgradeCost(a, 'efficacite')).toBe(6);
  expect(upgradeCost(buyUpgrade(a, 'efficacite'), 'efficacite')).toBe(12);
});

test('achat refusé si plans insuffisants ou déjà au maximum', () => {
  const s = { ...game(), prestige: { ...game().prestige, plans: D(4) } };
  expect(canBuyUpgrade(s, 'demarrage_rapide')).toBe(false);
  expect(buyUpgrade(s, 'demarrage_rapide')).toBe(s);
  const r = { ...s, prestige: { ...s.prestige, plans: D(100), upgrades: { demarrage_rapide: 1 } } };
  expect(buyUpgrade(r, 'demarrage_rapide')).toBe(r);
});
