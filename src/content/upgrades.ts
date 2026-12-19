import type { UpgradeDef } from './types';

const once = (id: string, name: string, cost: number, description: string): UpgradeDef =>
  ({ id, name, description, cost: () => cost, maxLevel: 1 });

export const UPGRADES: UpgradeDef[] = [
  once('demarrage_rapide', 'Démarrage rapide', 5, 'Chaque refondation démarre avec 1 000 minerai et 500 oxygène.'),
  once('archives', 'Archives de recherche', 10, 'Coûts de recherche ×0,75.'),
  once('veille_longue', 'Veille longue', 10, 'Absence prise en compte 8 h de plus.'),
  once('sondes', 'Sondes pré-déployées', 12, 'Événements 1,25× plus fréquents.'),
  once('grille_prefab', 'Grille préfabriquée', 15, 'Chaque refondation démarre avec une grille 4×4.'),
  once('equipage_aguerri', 'Équipage aguerri', 15, 'Quartiers : +2 équipage par niveau.'),
  once('negociateurs', 'Négociateurs', 15, 'Coûts des événements ×0,7.'),
  once('memoire_synergies', 'Mémoire des synergies', 20, 'Bonus de synergie positifs ×1,5.'),
  once('bonne_etoile', 'Bonne étoile', 20, 'Les issues favorables des événements ont 15 points de chance en plus.'),
  once('economie_echelle', 'Économie d’échelle', 25, 'Croissance du coût de tous les modules −0,01.'),
  once('heritage', 'Héritage', 30, 'Chaque refondation démarre avec Raffinage et Extension modulaire I.'),
  { id: 'efficacite', name: 'Efficacité', description: 'Toute la production ×1,25 par niveau.', cost: (level) => 3 * Math.pow(2, level), maxLevel: Infinity },
];
