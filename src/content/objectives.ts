import type { ObjectiveDef } from './types';
import { owns, levelOf, totalLevels, has, gridFull } from './helpers';
import { RESEARCH } from './research';
import { activeSynergyCount } from '../systems/modifiers';

const build = (id: Parameters<typeof owns>[1], name: string, reward: ObjectiveDef['reward']): ObjectiveDef =>
  ({ text: `Construire ${name}`, check: s => owns(s, id), reward });
const research = (id: string, name: string, reward: ObjectiveDef['reward']): ObjectiveDef =>
  ({ text: `Acquérir ${name}`, check: s => has(s, id), reward });

export const OBJECTIVES: ObjectiveDef[] = [
  build('solar', 'un panneau solaire', { ore: 10 }),
  build('drill', 'une foreuse', { ore: 10 }),
  { text: 'Posséder 100 minerai', check: s => s.resources.ore.gte(100), reward: { ore: 25 }, progress: s => [s.resources.ore.toNumber(), 100] },
  build('recycler', 'un recycleur d’O₂', { oxygen: 50 }),
  { text: 'Monter une foreuse au niveau 5', check: s => levelOf(s, 'drill') >= 5, reward: { ore: 100 }, progress: s => [levelOf(s, 'drill'), 5] },
  build('quarters', 'des quartiers d’équipage', { ore: 100 }),
  build('lab', 'un laboratoire', { research: 10 }),
  { text: 'Acquérir une recherche', check: s => s.research.length > 0, reward: { research: 20 } },
  { text: 'Remplir toute la grille', check: s => gridFull(s), reward: { ore: 500 } },
  research('raffinage', 'Raffinage', { ore: 1000 }),
  { text: 'Produire 100 métal au total', check: s => s.stats.produced.metal.gte(100), reward: { metal: 50 }, progress: s => [s.stats.produced.metal.toNumber(), 100] },
  research('extension_1', 'Extension modulaire I', { research: 200 }),
  { text: 'Atteindre 50 niveaux de modules au total', check: s => totalLevels(s) >= 50, reward: { metal: 200 }, progress: s => [totalLevels(s), 50] },
  build('deep_drill', 'une Foreuse profonde', { ore: 10000 }),
  build('geothermal', 'un Puits géothermique', { metal: 500 }),
  build('fusion', 'un Réacteur à fusion', { metal: 1000 }),
  build('smelter', 'un Haut fourneau', { ore: 50000 }),
  build('datacenter', 'un Centre de calcul', { research: 2000 }),
  research('automatisation', 'Automatisation', { metal: 5000 }),
  research('extension_2', 'Extension modulaire II', { research: 5000 }),
  { text: 'Atteindre 400 niveaux de modules au total', check: s => totalLevels(s) >= 400, reward: { metal: 3000 }, progress: s => [totalLevels(s), 400] },
  { text: 'Produire 40 000 métal au total', check: s => s.stats.produced.metal.gte(40000), reward: { research: 3000 }, progress: s => [s.stats.produced.metal.toNumber(), 40000] },
  { text: 'Produire 100 000 métal au total', check: s => s.stats.produced.metal.gte(100000), reward: { metal: 8000 }, progress: s => [s.stats.produced.metal.toNumber(), 100000] },
  research('ere_station', 'Plans de la station (ère 2)', { research: 10000 }),
  { text: 'Activer 3 synergies positives', check: s => activeSynergyCount(s) >= 3, reward: { metal: 20000 }, progress: s => [activeSynergyCount(s), 3] },
  { text: 'Répondre à 3 événements', check: s => s.stats.eventsResolved >= 3, reward: { research: 30000 }, progress: s => [s.stats.eventsResolved, 3] },
  build('observatory', 'un Observatoire', { research: 40000 }),
  { text: 'Produire 100 composants au total', check: s => s.stats.produced.components.gte(100), reward: { components: 50 }, progress: s => [s.stats.produced.components.toNumber(), 100] },
  build('drone_bay', 'une Baie de drones', { components: 200 }),
  research('extension_3', 'Extension modulaire III', { components: 300 }),
  { text: 'Effectuer une refondation', check: s => s.prestige.refoundations >= 1, reward: { plans: 2 } },
  { text: 'Acheter une amélioration permanente', check: s => Object.values(s.prestige.upgrades).some(l => l > 0), reward: { plans: 2 } },
  build('cryo', 'un Laboratoire cryogénique', { components: 2000 }),
  { text: 'Atteindre le niveau 50 sur un module', check: s => s.stats.maxLevel >= 50, reward: { plans: 3 }, progress: s => [s.stats.maxLevel, 50] },
  { text: 'Répondre à 25 événements', check: s => s.stats.eventsResolved >= 25, reward: { plans: 3 }, progress: s => [s.stats.eventsResolved, 25] },
  research('extension_4', 'Extension modulaire IV', { plans: 5 }),
  { text: 'Effectuer 5 refondations', check: s => s.prestige.refoundations >= 5, reward: { plans: 10 }, progress: s => [s.prestige.refoundations, 5] },
  { text: 'Acquérir toutes les recherches', check: s => RESEARCH.every(r => has(s, r.id)), reward: { plans: 20 }, progress: s => [s.research.length, RESEARCH.length] },
];
