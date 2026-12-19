import type { AchievementDef } from './types';
import type { GameState, ResourceId } from '../core/types';
import { levelOf, has, gridFull } from './helpers';
import { RESEARCH } from './research';
import { activeSynergyCount, negativeSynergyCount } from '../systems/modifiers';
import { computeRates } from '../systems/production';

const produced = (id: string, name: string, resource: ResourceId, amount: number, label: string): AchievementDef =>
  ({ id, name, description: `${label}`, check: (s: GameState) => s.stats.produced[resource].gte(amount) });
const DAY = 86400;
const played = (s: GameState) => s.stats.activeTime + s.stats.offlineTime;

export const ACHIEVEMENTS: AchievementDef[] = [
  produced('minerai_1', 'Premiers cailloux', 'ore', 1e3, '1 000 minerai produits au total'),
  produced('minerai_2', 'Mine à ciel ouvert', 'ore', 1e6, '1 million de minerai produits'),
  produced('minerai_3', 'Planète creuse', 'ore', 1e9, '1 milliard de minerai produits'),
  produced('minerai_4', 'Dévoreur de mondes', 'ore', 1e12, '1 billion de minerai produits'),
  produced('minerai_5', 'Ceinture d’astéroïdes', 'ore', 1e15, '1 billiard de minerai produits'),
  produced('donnees_1', 'Curiosité', 'research', 1e3, '1 000 données produites'),
  produced('donnees_2', 'Encyclopédie', 'research', 1e6, '1 million de données produites'),
  produced('metal_1', 'Forge', 'metal', 1e4, '10 000 métal produit'),
  produced('metal_2', 'Fonderie stellaire', 'metal', 1e7, '10 millions de métal produit'),
  produced('composants_1', 'Microélectronique', 'components', 1e4, '10 000 composants produits'),
  produced('composants_2', 'Nanousine', 'components', 1e7, '10 millions de composants produits'),
  { id: 'niveau_25', name: 'Spécialiste', description: 'Un module au niveau 25', check: s => s.stats.maxLevel >= 25 },
  { id: 'niveau_100', name: 'Obsession', description: 'Un module au niveau 100', check: s => s.stats.maxLevel >= 100 },
  { id: 'fusion_10', name: 'Petit soleil', description: 'Un Réacteur à fusion au niveau 10', check: s => levelOf(s, 'fusion') >= 10 },
  { id: 'drones_50', name: 'Essaim', description: 'Une Baie de drones au niveau 50', check: s => levelOf(s, 'drone_bay') >= 50 },
  { id: 'grille_pleine', name: 'Pas un mètre carré', description: 'Remplir entièrement une grille d’au moins 4×4', check: s => s.grid.size >= 4 && gridFull(s) },
  { id: 'grille_7', name: 'Station tentaculaire', description: 'Atteindre une grille 7×7', check: s => s.grid.size >= 7 },
  { id: 'synergies_5', name: 'Harmonie', description: '5 synergies positives actives', check: s => activeSynergyCount(s) >= 5 },
  { id: 'synergies_10', name: 'Symphonie', description: '10 synergies positives actives', check: s => activeSynergyCount(s) >= 10 },
  { id: 'ca_tremble', name: 'Ça tremble', description: 'Avoir une synergie négative active', check: s => negativeSynergyCount(s) >= 1 },
  { id: 'evenements_10', name: 'Gestionnaire de crise', description: '10 événements résolus', check: s => s.stats.eventsResolved >= 10 },
  { id: 'evenements_100', name: 'Rien ne m’étonne', description: '100 événements résolus', check: s => s.stats.eventsResolved >= 100 },
  { id: 'evenements_500', name: 'Vétéran des crises', description: '500 événements résolus', check: s => s.stats.eventsResolved >= 500 },
  { id: 'refondation_1', name: 'Recommencer en mieux', description: '1 refondation', check: s => s.prestige.refoundations >= 1 },
  { id: 'refondation_5', name: 'Architecte', description: '5 refondations', check: s => s.prestige.refoundations >= 5 },
  { id: 'refondation_20', name: 'Bâtisseur éternel', description: '20 refondations', check: s => s.prestige.refoundations >= 20 },
  { id: 'plans_100', name: 'Archiviste', description: '100 plans gagnés au total', check: s => s.prestige.plansEver.gte(100) },
  { id: 'efficacite_10', name: 'Optimisation extrême', description: 'Efficacité au niveau 10', check: s => (s.prestige.upgrades.efficacite ?? 0) >= 10 },
  { id: 'energie_1e6', name: 'Centrale stellaire', description: 'Produire 1 million d’énergie par seconde', check: s => computeRates(s).energyProduced.gte(1e6) },
  { id: 'absence_8h', name: 'Bon retour', description: 'Revenir après 8 h d’absence', check: (_s, ctx) => ctx.offlineSeconds >= 8 * 3600 },
  { id: 'jeu_1j', name: 'Habitué', description: '1 jour de jeu cumulé', check: s => played(s) >= DAY },
  { id: 'jeu_7j', name: 'Résident', description: '7 jours de jeu cumulé', check: s => played(s) >= 7 * DAY },
  { id: 'jeu_30j', name: 'Colon permanent', description: '30 jours de jeu cumulé', check: s => played(s) >= 30 * DAY },
  { id: 'jeu_365j', name: 'Vétéran', description: '365 jours de jeu cumulé', check: s => played(s) >= 365 * DAY },
  { id: 'toute_recherche', name: 'Savoir absolu', description: 'Toutes les recherches acquises', check: s => RESEARCH.every(r => has(s, r.id)) },
  { id: 'sans_pause', name: 'Débrouillard', description: 'Atteindre l’ère 2 sans jamais manquer d’oxygène depuis la dernière refondation', check: s => has(s, 'ere_station') && !s.stats.oxygenOutThisRun },
];
