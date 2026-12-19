import { checkProgress, currentObjective, newlyEarned } from '../src/systems/progress';
import { OBJECTIVES, ACHIEVEMENTS } from '../src/content';
import { D } from '../src/core/decimal';
import { game } from './helpers/state';

const CMD = { 4: ['command', 1] } as const;
const ach = (id: string) => ACHIEVEMENTS.find(a => a.id === id)!;

test('objectif 1 validé et récompense versée', () => {
  const s = game({ bays: { ...CMD, 0: ['solar', 1] }, res: { ore: 0 }, objectiveIndex: 0 });
  const s2 = checkProgress(s);
  expect(s2.objectiveIndex).toBe(1);
  expect(s2.resources.ore.toNumber()).toBe(10);
});

test('un seul objectif par appel', () => {
  const s = game({ bays: { ...CMD, 0: ['solar', 1], 1: ['drill', 1] }, objectiveIndex: 0 });
  expect(checkProgress(s).objectiveIndex).toBe(1);
  expect(checkProgress(checkProgress(s)).objectiveIndex).toBe(2);
});

test('objectif non rempli → index inchangé', () => {
  expect(checkProgress(game({ objectiveIndex: 0 })).objectiveIndex).toBe(0);
});

test('récompense en plans', () => {
  const s = { ...game(), objectiveIndex: 30 };
  const s2 = checkProgress({ ...s, prestige: { ...s.prestige, refoundations: 1 } });
  expect(s2.prestige.plans.toNumber()).toBe(2);
});

test('fin du journal', () => {
  const s = { ...game(), objectiveIndex: OBJECTIVES.length };
  expect(currentObjective(s)).toBeNull();
  expect(checkProgress(s).objectiveIndex).toBe(OBJECTIVES.length);
});

test('objectif « 3 synergies positives »', () => {
  const s = { ...game({ bays: { 4: ['solar', 1], 1: ['battery', 1], 3: ['battery', 1], 5: ['battery', 1] }, research: ['ere_station'] }), objectiveIndex: 24 };
  expect(OBJECTIVES[24].check(s)).toBe(true);
});

test('succès : synergies, synergie négative, énergie', () => {
  const syn = game({ bays: { 4: ['solar', 1], 1: ['battery', 1], 3: ['battery', 1], 5: ['battery', 1], 7: ['battery', 1], 0: ['solar', 1] }, research: ['ere_station'] });
  expect(ach('synergies_5').check(syn, { offlineSeconds: 0 })).toBe(true);
  expect(ach('synergies_10').check(syn, { offlineSeconds: 0 })).toBe(false);
  const neg = game({ bays: { 4: ['lab', 1], 1: ['drill', 1] }, research: ['ere_station'] });
  expect(ach('ca_tremble').check(neg, { offlineSeconds: 0 })).toBe(true);
  const energy = game({ bays: { 0: ['solar', 1] } });
  expect(ach('energie_1e6').check(energy, { offlineSeconds: 0 })).toBe(false);
  const big = { ...energy, prestige: { ...energy.prestige, plansEver: D(1e8) } };
  expect(ach('energie_1e6').check(big, { offlineSeconds: 0 })).toBe(true);
});

test('succès ajoutés et conservés', () => {
  const s = game({ bays: { ...CMD } });
  const s2 = { ...s, stats: { ...s.stats, produced: { ...s.stats.produced, ore: D(1000) } } };
  const s3 = checkProgress(s2);
  expect(s3.achievements).toContain('minerai_1');
  expect(checkProgress(s3).achievements.filter(a => a === 'minerai_1')).toHaveLength(1);
});

test('absence de 8 h via ctx', () => {
  expect(checkProgress(game(), { offlineSeconds: 8 * 3600 }).achievements).toContain('absence_8h');
  expect(checkProgress(game(), { offlineSeconds: 100 }).achievements).not.toContain('absence_8h');
});

test('sans_pause', () => {
  const s = game({ research: ['ere_station'] });
  expect(checkProgress(s).achievements).toContain('sans_pause');
  expect(checkProgress({ ...s, stats: { ...s.stats, oxygenOutThisRun: true } }).achievements).not.toContain('sans_pause');
});

test('newlyEarned décrit objectifs et succès', () => {
  const s = game({ bays: { ...CMD, 0: ['solar', 1] }, objectiveIndex: 0 });
  const s2 = { ...s, stats: { ...s.stats, produced: { ...s.stats.produced, ore: D(1000) } } };
  const msgs = newlyEarned(s2, checkProgress(s2));
  expect(msgs.some(m => m.includes('panneau solaire'))).toBe(true);
  expect(msgs.some(m => m.includes('Premiers cailloux'))).toBe(true);
});
