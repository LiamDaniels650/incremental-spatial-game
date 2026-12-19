import { newGame } from '../src/core/state';

test('newGame', () => {
  const s = newGame(1000, 7);
  expect(s.resources.ore.eq(30)).toBe(true);
  expect(s.resources.oxygen.eq(100)).toBe(true);
  expect(s.resources.metal.eq(0)).toBe(true);
  expect(s.grid.size).toBe(3);
  expect(s.grid.bays[4]).toEqual({ module: 'command', level: 1, disabledUntil: 0 });
  expect(s.grid.bays.filter(b => b).length).toBe(1);
  expect(s.lastTick).toBe(1000); expect(s.seed).toBe(7);
  expect(s.prestige.refoundations).toBe(0); expect(s.objectiveIndex).toBe(0);
});

test('carry + démarrage rapide + grille préfab + héritage', () => {
  const base = newGame(0, 1);
  const carry = { ...base, prestige: { ...base.prestige, upgrades: { demarrage_rapide: 1, grille_prefab: 1, heritage: 1 } } };
  const s = newGame(0, 1, carry);
  expect(s.resources.ore.eq(1000)).toBe(true);
  expect(s.resources.oxygen.eq(500)).toBe(true);
  expect(s.grid.size).toBe(4);
  expect(s.grid.bays.filter(b => b?.module === 'command').length).toBe(1);
  expect(s.research).toEqual(expect.arrayContaining(['raffinage', 'extension_1']));
});

test('carry remet la production de la refondation à zéro', () => {
  const base = newGame(0, 1);
  base.stats.producedRun.metal = base.stats.producedRun.metal.add(500);
  base.stats.produced.metal = base.stats.produced.metal.add(500);
  const s = newGame(0, 2, base);
  expect(s.stats.producedRun.metal.eq(0)).toBe(true);
  expect(s.stats.produced.metal.eq(500)).toBe(true);
});
