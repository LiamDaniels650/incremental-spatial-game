import { computeRates, applyProduction } from '../src/systems/production';
import { game } from './helpers/state';

const CMD = { 4: ['command', 1] } as const;

test('énergie suffisante', () => {
  const r = computeRates(game({ bays: { ...CMD, 0: ['solar', 1], 1: ['drill', 1] } }));
  expect(r.energyEff).toBe(1);
  expect(r.perSecond.ore.toNumber()).toBeCloseTo(1);
  expect(r.energyProduced.toNumber()).toBeCloseTo(3);
  expect(r.energyConsumed.toNumber()).toBeCloseTo(1);
});

test('déficit énergétique au prorata', () => {
  const r = computeRates(game({ bays: { ...CMD, 0: ['solar', 1], 1: ['quarters', 1], 2: ['drill', 6] } }));
  expect(r.energyEff).toBeCloseTo(3 / 6.5);
  expect(r.crewCapacity.toNumber()).toBeCloseTo(8);
  expect(r.perSecond.ore.toNumber()).toBeCloseTo(6 * 3 / 6.5);
});

test('pénurie d’équipage', () => {
  const r = computeRates(game({ bays: { ...CMD, 0: ['solar', 2], 1: ['drill', 6] } }));
  expect(r.crewEff).toBeCloseTo(0.5);
  expect(r.perSecond.ore.toNumber()).toBeCloseTo(3);
});

test('équipage respire', () => {
  const r = computeRates(game({ bays: { 0: ['solar', 1], 1: ['drill', 2], 2: ['quarters', 1] } }));
  expect(r.perSecond.oxygen.toNumber()).toBeCloseTo(-0.2);
});

test('oxygène épuisé : tout ralentit sauf panneaux', () => {
  const s = game({ bays: { 0: ['solar', 1], 1: ['drill', 1], 2: ['quarters', 1] }, res: { oxygen: 0 } });
  const r = computeRates(s);
  expect(r.oxygenEff).toBe(0);
  expect(r.perSecond.ore.toNumber()).toBe(0);
  expect(r.energyProduced.toNumber()).toBeCloseTo(3);
  const s2 = applyProduction(s, 10);
  expect(s2.resources.oxygen.toNumber()).toBe(0);
  expect(s2.stats.oxygenOutThisRun).toBe(true);
});

test('oxygène qui s’épuise pendant un tick reste à 0', () => {
  const s = game({ bays: { 0: ['solar', 1], 1: ['drill', 2], 2: ['quarters', 1] }, res: { oxygen: 1 } });
  const s2 = applyProduction(s, 100);
  expect(s2.resources.oxygen.toNumber()).toBe(0);
  expect(s2.stats.oxygenOutThisRun).toBe(true);
});

test('raffinerie limitée par le minerai', () => {
  const s = game({ bays: { ...CMD, 0: ['refinery', 1], 1: ['solar', 1] }, res: { ore: 5 }, research: ['raffinage'] });
  const s2 = applyProduction(s, 10);
  expect(s2.resources.metal.toNumber()).toBeCloseTo(0.625);
  expect(s2.resources.ore.toNumber()).toBeCloseTo(0);
  expect(s2.resources.ore.gte(0)).toBe(true);
});

test('raffinerie alimentée par les foreuses pendant le tick', () => {
  const s = game({ bays: { ...CMD, 0: ['refinery', 1], 1: ['solar', 3], 2: ['drill', 4], 3: ['quarters', 1] }, res: { ore: 0 } });
  const s2 = applyProduction(s, 10);
  expect(s2.resources.metal.toNumber()).toBeCloseTo(5);
  expect(s2.resources.ore.toNumber()).toBeCloseTo(0);
});

test('statistiques de production', () => {
  const s = applyProduction(game({ bays: { ...CMD, 0: ['solar', 1], 1: ['drill', 1] } }), 10);
  expect(s.stats.produced.ore.toNumber()).toBeCloseTo(10);
  expect(s.stats.producedRun.ore.toNumber()).toBeCloseTo(10);
  expect(s.resources.ore.toNumber()).toBeCloseTo(40);
});

test('équipage aguerri', () => {
  const r = computeRates(game({ bays: { ...CMD, 0: ['quarters', 2] }, upgrades: { equipage_aguerri: 1 } }));
  expect(r.crewCapacity.toNumber()).toBeCloseTo(3 + 2 * 7);
});

test('effet crew et energyUse', () => {
  const s = { ...game({ bays: { ...CMD, 0: ['solar', 1], 1: ['drill', 2] } }),
    effects: [{ target: 'crew' as const, factor: 0.5, endsAt: 99 }, { target: 'energyUse' as const, factor: 0.5, endsAt: 99 }] };
  const r = computeRates(s);
  expect(r.crewCapacity.toNumber()).toBeCloseTo(1.5);
  expect(r.energyConsumed.toNumber()).toBeCloseTo(1);
});

test('très grands nombres', () => {
  const s = game({ bays: { ...CMD, 0: ['solar', 1], 1: ['drill', 1] }, res: { ore: '1e400' } });
  const s2 = applyProduction(s, 10);
  expect(s2.resources.ore.gte('1e400')).toBe(true);
  expect(Number.isNaN(s2.resources.ore.mag)).toBe(false);
});

test('pas de blocage sans oxygène : le commandement fournit de l’air de secours', () => {
  const s = game({ bays: { ...CMD, 0: ['solar', 6], 1: ['drill', 6], 2: ['quarters', 2] }, res: { ore: 0, oxygen: 0 } });
  const r = computeRates(s);
  expect(r.perSecond.ore.toNumber()).toBeGreaterThan(0);
  const later = applyProduction(s, 600);
  expect(later.resources.ore.toNumber()).toBeGreaterThanOrEqual(30); // de quoi acheter un recycleur
});

test('pas de blocage sans énergie : le commandement extrait un peu de minerai de secours', () => {
  const s = game({ bays: { ...CMD, 0: ['drill', 3], 1: ['quarters', 2] }, res: { ore: 0 } });
  expect(computeRates(s).energyEff).toBe(0);
  const later = applyProduction(s, 120);
  expect(later.resources.ore.toNumber()).toBeGreaterThanOrEqual(15); // de quoi acheter un panneau solaire
});
