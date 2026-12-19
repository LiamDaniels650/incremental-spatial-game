import type { RoleId, TraitId } from '../core/types';
import type { RoleDef, TraitDef } from './types';

export const ROLES: Record<RoleId, RoleDef> = {
  boulanger: { id: 'boulanger', name: 'Boulanger', salaries: [1750, 1900, 2100, 2400, 2800], stage: 2, crafts: ['pain'] },
  patissier: { id: 'patissier', name: 'Pâtissier', salaries: [1800, 2000, 2200, 2500, 2900], stage: 2, crafts: ['patisserie'] },
  vendeur: { id: 'vendeur', name: 'Vendeur', salaries: [1700, 1800, 1950, 2150, 2400], stage: 2, crafts: [] },
  apprenti: { id: 'apprenti', name: 'Apprenti', salaries: [900, 900, 900, 900, 900], stage: 2, crafts: ['pain', 'patisserie'] },
  livreur: { id: 'livreur', name: 'Livreur', salaries: [1850, 1950, 2050, 2200, 2400], stage: 3, crafts: [] },
  gerant: { id: 'gerant', name: 'Gérant', salaries: [2900, 3300, 3800, 4400, 5000], stage: 3, crafts: [] },
};

export const EMPLOYER_CHARGES = 0.45;
export const OVERTIME_RATE = 1.25;
export const HOURS_PER_DAY = 7;
export const TRIAL_DAYS = 30;
/** Points d'expérience (1 par heure) pour passer du niveau n à n+1 : XP_PER_LEVEL × n. */
export const XP_PER_LEVEL = { employee: 400, founder: 150 };

export const TRAITS: Record<TraitId, TraitDef> = {
  matinal: { id: 'matinal', name: 'Matinal', description: 'Production +10 %.' },
  perfectionniste: { id: 'perfectionniste', name: 'Perfectionniste', description: 'Compte un niveau de plus pour la qualité, mais 10 % plus lent.' },
  rapide: { id: 'rapide', name: 'Rapide', description: 'Travaille 15 % plus vite.' },
  souriant: { id: 'souriant', name: 'Souriant', description: 'Vendeur : ses clients sont plus satisfaits (+5).' },
  fiable: { id: 'fiable', name: 'Fiable', description: 'Jamais malade, deux fois moins de risque de démission.' },
  ambitieux: { id: 'ambitieux', name: 'Ambitieux', description: 'Apprend 1,5 fois plus vite, demande une augmentation tous les 6 mois.' },
  raleur: { id: 'raleur', name: 'Râleur', description: 'Fait baisser le moral de ses collègues.' },
  apprenant: { id: 'apprenant', name: 'Apprenant', description: 'Apprend deux fois plus vite.' },
  polyvalent: { id: 'polyvalent', name: 'Polyvalent', description: 'Aussi bon en pain qu’en pâtisserie.' },
  fragile: { id: 'fragile', name: 'Fragile', description: 'Tombe malade deux fois plus souvent.' },
  loyal: { id: 'loyal', name: 'Loyal', description: 'Son moral ne descend jamais sous 40.' },
};

export const FIRST_NAMES = ['Léa', 'Hugo', 'Chloé', 'Lucas', 'Manon', 'Nathan', 'Emma', 'Louis', 'Camille', 'Jules', 'Inès', 'Gabriel', 'Sarah', 'Arthur', 'Jade', 'Raphaël', 'Lina', 'Adam', 'Zoé', 'Tom', 'Louise', 'Malik', 'Alice', 'Yanis', 'Clara', 'Noah', 'Anaïs', 'Sacha', 'Mila', 'Enzo', 'Rose', 'Théo', 'Nina', 'Samuel', 'Lucie', 'Mehdi', 'Julia', 'Antoine', 'Eva', 'Karim'];
export const LAST_NAMES = ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'David', 'Bertrand', 'Roux', 'Vincent', 'Fournier', 'Morel', 'Girard', 'André', 'Mercier', 'Dupont', 'Lambert', 'Bonnet', 'François', 'Martinez', 'Legrand', 'Garnier', 'Faure', 'Rousseau', 'Blanc', 'Guerin', 'Muller', 'Henry', 'Roussel', 'Nicolas', 'Perrin'];
