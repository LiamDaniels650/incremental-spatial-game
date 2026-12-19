// Garde-fou d'équilibrage : un joueur automatique raisonnable doit tenir les cibles de rythme du jalon 1
// (tolérance ×1,5). Pour voir tout le déroulé : npm run pacing -- 72
import { runBot } from '../src/sim/bot';

const TOL = 1.5;
const { milestones } = runBot(14, { refound: true, step: 30 });
const at = (k: string) => milestones[k];
const missions = Object.entries(milestones).filter(([k]) => k.startsWith('mission')).map(([, h]) => h);

test('première recherche en moins de 5 min', () => {
  expect(at('1re recherche') * 60).toBeLessThan(5 * TOL);
});

test('ère 2 entre 1 h et 3 h', () => {
  expect(at('ère 2')).toBeGreaterThan(1 / TOL);
  expect(at('ère 2')).toBeLessThan(3 * TOL);
});

test('pas plus de 30 min entre deux missions avant l’ère 2', () => {
  const before = [0, ...missions.filter(h => h <= at('ère 2'))];
  const gaps = before.slice(1).map((h, i) => h - before[i]);
  expect(Math.max(...gaps) * 60).toBeLessThan(30 * TOL);
});

test('première refondation après au moins 6 h', () => {
  // la borne haute (48 h) dépasse la durée simulée : on vérifie qu'elle arrive bien dans les 14 h
  expect(at('refondation 1')).toBeGreaterThan(6 / TOL);
  expect(at('refondation 1')).toBeLessThan(48 * TOL);
});
