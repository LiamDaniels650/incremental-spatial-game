import { levelCost, bulkCost, maxAffordable, build, upgrade, demolish, swap, neighbors, isEdge, resizeGrid, isModuleUnlocked, era, canAfford } from '../src/systems/grid';
import { newGame } from '../src/core/state';
import { game } from './helpers/state';

test('coût du niveau 3→4 de foreuse = 10×1.15^3', () =>
  expect(levelCost(newGame(0, 1), 'drill', 3).ore!.toNumber()).toBeCloseTo(15.20875, 4));

test('bulkCost = somme géométrique', () => {
  const s = newGame(0, 1);
  const expected = [0, 1, 2].reduce((a, l) => a + 10 * 1.15 ** l, 0);
  expect(bulkCost(s, 'drill', 0, 3).ore!.toNumber()).toBeCloseTo(expected, 6);
});

test('build puis upgrade', () => {
  let s = build(game({ res: { ore: 100 } }), 0, 'solar');
  expect(s.grid.bays[0]).toEqual({ module: 'solar', level: 1, disabledUntil: 0 });
  expect(s.resources.ore.toNumber()).toBeCloseTo(85);
  s = upgrade(s, 0, 1);
  expect(s.grid.bays[0]!.level).toBe(2);
  expect(s.resources.ore.toNumber()).toBeCloseTo(85 - 15 * 1.15);
});

test('upgrade max achète tout ce qui est abordable', () => {
  const s = game({ bays: { 0: ['drill', 1] }, res: { ore: 1000 } });
  let expected = 1, spent = 0;
  while (spent + 10 * 1.15 ** expected <= 1000) { spent += 10 * 1.15 ** expected; expected++; }
  expect(maxAffordable(s, 0)).toBe(expected - 1);
  const s2 = upgrade(s, 0, 'max');
  expect(s2.grid.bays[0]!.level).toBe(expected);
  expect(s2.stats.maxLevel).toBe(expected);
  expect(s2.resources.ore.gte(0)).toBe(true);
});

test('upgrade ×10 limité à ce qui est abordable', () => {
  const s = game({ bays: { 0: ['drill', 1] }, res: { ore: 50 } });
  expect(upgrade(s, 0, 10).grid.bays[0]!.level).toBe(maxAffordable(s, 0) + 1);
});

test('actions impossibles → même objet', () => {
  const s = newGame(0, 1);
  expect(build(s, 4, 'drill')).toBe(s);                 // baie occupée (commandement)
  expect(build(s, 0, 'lab')).toBe(s);                   // verrouillé
  expect(build(game({ res: { ore: 5 } }), 0, 'drill').resources.ore.toNumber()).toBe(5);
  const poor = game({ res: { ore: 5 } });
  expect(build(poor, 0, 'drill')).toBe(poor);           // inabordable
  expect(upgrade(s, 0, 1)).toBe(s);                     // baie vide
  expect(upgrade(poor, 4, 1)).toBe(poor);               // module fixe
});

test('laboratoire débloqué après 200 minerai produits', () => {
  const s = newGame(0, 1);
  expect(isModuleUnlocked(s, 'lab')).toBe(false);
  const s2 = { ...s, stats: { ...s.stats, produced: { ...s.stats.produced, ore: s.stats.produced.ore.add(200) } } };
  expect(isModuleUnlocked(s2, 'lab')).toBe(true);
});

test('commandement indestructible et non échangeable', () => {
  const s = game({ bays: { 4: ['command', 1], 0: ['drill', 1] }, research: ['ere_station'] });
  expect(demolish(s, 4)).toBe(s);
  expect(swap(s, 4, 0)).toBe(s);
});

test('démolir vide la baie', () => {
  const s = game({ bays: { 0: ['drill', 3] } });
  expect(demolish(s, 0).grid.bays[0]).toBeNull();
});

test('swap refusé en ère 1, accepté en ère 2', () => {
  const s = game({ bays: { 0: ['drill', 3], 1: ['solar', 2] } });
  expect(era(s)).toBe(1);
  expect(swap(s, 0, 1)).toBe(s);
  const s2 = { ...s, research: ['ere_station'] };
  expect(era(s2)).toBe(2);
  const r = swap(s2, 0, 1);
  expect(r.grid.bays[0]!.module).toBe('solar'); expect(r.grid.bays[1]!.module).toBe('drill');
  expect(swap(s2, 0, 2).grid.bays[2]!.module).toBe('drill');   // échange avec baie vide = déplacement
});

test('vent solaire seulement en bordure', () => {
  const s = game({ size: 5, res: { metal: 1e6 }, refoundations: 4, research: ['ere_station'] });
  expect(isEdge(5, 0)).toBe(true); expect(isEdge(5, 12)).toBe(false);
  expect(build(s, 12, 'wind')).toBe(s);
  expect(build(s, 0, 'wind').grid.bays[0]!.module).toBe('wind');
  const placed = { ...build(s, 0, 'wind') };
  expect(swap(placed, 0, 12)).toBe(placed);
});

test('voisins orthogonaux', () => {
  expect(neighbors(3, 4).sort()).toEqual([1, 3, 5, 7]);
  expect(neighbors(3, 0).sort()).toEqual([1, 3]);
  expect(neighbors(3, 2).sort()).toEqual([1, 5]);
});

test('resizeGrid 3→5 garde les voisinages', () => {
  const s = game({ bays: { 4: ['command', 1], 5: ['drill', 2], 0: ['solar', 1] } });
  const g = resizeGrid(s.grid, 5);
  expect(g.size).toBe(5);
  expect(g.bays[12]!.module).toBe('command');  // (2,2)
  expect(g.bays[13]!.module).toBe('drill');    // (3,2)
  expect(g.bays[6]!.module).toBe('solar');     // (1,1)
  expect(g.bays.filter(Boolean)).toHaveLength(3);
  expect(resizeGrid(g, 4)).toBe(g);            // jamais de réduction
});

test('logistique et économie d’échelle réduisent les coûts', () => {
  const base = levelCost(game(), 'drill', 5).ore!.toNumber();
  expect(levelCost(game({ research: ['logistique'] }), 'drill', 5).ore!.toNumber()).toBeCloseTo(base * 0.9);
  expect(levelCost(game({ upgrades: { economie_echelle: 1 } }), 'drill', 5).ore!.toNumber()).toBeCloseTo(10 * 1.14 ** 5);
});

test('canAfford', () => {
  expect(canAfford(game({ res: { ore: 10 } }), levelCost(game(), 'drill', 0))).toBe(true);
  expect(canAfford(game({ res: { ore: 9 } }), levelCost(game(), 'drill', 0))).toBe(false);
});

test('ne mute pas', () => {
  const s = newGame(0, 1);
  build(s, 0, 'drill');
  expect(s.grid.bays[0]).toBeNull(); expect(s.resources.ore.toNumber()).toBe(30);
});
