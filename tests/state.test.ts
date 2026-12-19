import { newGame, CURRENT_VERSION } from '../src/core/state';

test('nouvelle partie', () => {
  const s = newGame(1);
  expect(s.version).toBe(CURRENT_VERSION);
  expect(s.day).toBe(0);
  expect(s.stage).toBe(1);
  expect(s.cash).toBe(3000);
  expect(s.founder.energy).toBe(100);
  expect(s.founder.skills.pain.level).toBe(2);
  expect(s.founder.skills.patisserie.level).toBe(1);
  expect(s.shops).toHaveLength(1);
  const stall = s.shops[0];
  expect(stall.district).toBe('marche');
  expect(stall.slots).toEqual([true, true, false, false]);
  expect(stall.openDays).toEqual([false, false, true, false, false, true, false]);
  expect(stall.equipment.four).toBe('four_domestique');
  expect(stall.reputation).toBe(50);
  expect(s.recipes).toEqual(['baguette', 'campagne', 'croissant', 'cookie']);
  expect(s.prices.baguette).toBe(1.2);
  expect(s.rivals.map(r => r.id)).toEqual(['fournil_marche']);
  expect(s.event).toBeNull();
});

test('graine différente → état aléatoire différent', () => {
  expect(newGame(1).rng).not.toBe(newGame(2).rng);
});
