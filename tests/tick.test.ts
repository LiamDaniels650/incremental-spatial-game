import { tick } from '../src/core/tick';
import { simulateOffline } from '../src/core/offline';
import { game } from './helpers/state';

const CMD = { 4: ['command', 1] } as const;

test('dt ≤ 0 → même objet', () => {
  const s = game();
  expect(tick(s, 0, { online: true })).toBe(s);
  expect(tick(s, -5, { online: true })).toBe(s);
});

test('tick avance clock, temps de jeu et ressources', () => {
  const s = tick(game({ bays: { ...CMD, 0: ['solar', 1], 1: ['drill', 1] } }), 10, { online: true });
  expect(s.clock).toBe(10);
  expect(s.stats.activeTime).toBe(10);
  expect(s.resources.ore.toNumber()).toBeCloseTo(40);
  const off = tick(game(), 5, { online: false });
  expect(off.stats.offlineTime).toBe(5); expect(off.stats.activeTime).toBe(0);
});

test('effets expirés retirés', () => {
  const s = { ...game(), clock: 0, effects: [{ target: 'all' as const, factor: 2, endsAt: 5 }, { target: 'all' as const, factor: 3, endsAt: 50 }] };
  const s2 = tick(s, 10, { online: true });
  expect(s2.effects).toEqual([{ target: 'all', factor: 3, endsAt: 50 }]);
});

test('hors-ligne plafonné', () => {
  const s = simulateOffline(game({ bays: { ...CMD, 0: ['solar', 1], 1: ['drill', 1] } }), 24 * 3600);
  expect(s.stats.offlineTime).toBeCloseTo(8 * 3600);
  expect(s.stats.longestOffline).toBeCloseTo(8 * 3600);
});

test('48 h simulées en moins d’une seconde', () => {
  const bays: Record<number, readonly [any, number]> = { 24: ['command', 1] };
  const mods = ['solar', 'drill', 'recycler', 'quarters', 'lab', 'refinery', 'fusion', 'datacenter', 'hydro', 'smelter'];
  for (let i = 0; i < 49; i++) if (i !== 24) bays[i] = [mods[i % mods.length], 20];
  const s = game({ size: 7, bays, research: ['mise_en_veille', 'hibernation', 'ere_station'], res: { ore: 1e6, oxygen: 1e6 } });
  const t0 = performance.now();
  const s2 = simulateOffline(s, 48 * 3600);
  expect(performance.now() - t0).toBeLessThan(1000);
  expect(s2.stats.offlineTime).toBeCloseTo(48 * 3600);
  expect(s2.event).toBeNull();
});

test('pas d’événement hors-ligne', () => {
  const s = { ...game({ research: ['ere_station'] }), nextEventAt: 0 };
  expect(simulateOffline(s, 3600).event).toBeNull();
});
