import type { DistrictId, RivalId } from '../core/types';
import type { DistrictDef, RivalDef } from './types';

export const DISTRICTS: Record<DistrictId, DistrictDef> = {
  marche: { id: 'marche', name: 'Marché du centre', description: 'Un étal le mercredi et le samedi matin.', visitors: { habitants: 90, familles: 40, gourmets: 15 }, rent: 0, keyMoney: 0, rivals: ['fournil_marche'], market: true },
  tilleuls: { id: 'tilleuls', name: 'Les Tilleuls', description: 'Quartier résidentiel calme, beaucoup de familles.', visitors: { habitants: 390, actifs: 45, familles: 180, gourmets: 40, etudiants: 30 }, rent: 1400, keyMoney: 25000, rivals: ['martin'] },
  centre: { id: 'centre', name: 'Centre-ville', description: 'Passant, varié, cher, et deux concurrents sérieux.', visitors: { habitants: 300, actifs: 330, familles: 180, gourmets: 120, etudiants: 90 }, rent: 3200, keyMoney: 60000, rivals: ['patisserie_marche', 'pains_co'] },
  affaires: { id: 'affaires', name: 'Quartier d’affaires', description: 'Des centaines d’actifs le midi, désert le week-end.', visitors: { habitants: 60, actifs: 720, gourmets: 90 }, rent: 3800, keyMoney: 70000, rivals: ['pains_co', 'snack_express'] },
  campus: { id: 'campus', name: 'Campus', description: 'Des étudiants nombreux et fauchés, vide l’été.', visitors: { habitants: 120, actifs: 60, etudiants: 630 }, rent: 1600, keyMoney: 30000, rivals: ['superette'] },
  gare: { id: 'gare', name: 'Gare', description: 'Un flot continu de voyageurs pressés.', visitors: { habitants: 150, actifs: 390, familles: 90, gourmets: 45, etudiants: 180 }, rent: 3000, keyMoney: 55000, rivals: ['relais_gare', 'pains_co'] },
};

export const DISTRICT_ORDER = Object.keys(DISTRICTS) as DistrictId[];

const ALL_WEEK = [0, 1, 2, 3, 4, 5, 6];
const SIX_DAYS = [1, 2, 3, 4, 5, 6];

export const RIVALS: Record<RivalId, RivalDef> = {
  fournil_marche: { id: 'fournil_marche', name: 'Le Fournil du marché', style: 'artisan', quality: 0.8, priceIndex: 1, reputation: 55, crafts: ['pain', 'patisserie'], openDays: [2, 5], marketDaysOnly: true },
  martin: { id: 'martin', name: 'Boulangerie Martin', style: 'pas chère', quality: 0.7, priceIndex: 0.9, reputation: 55, crafts: ['pain', 'patisserie'], openDays: SIX_DAYS },
  patisserie_marche: { id: 'patisserie_marche', name: 'Pâtisserie du Marché', style: 'haut de gamme', quality: 1.1, priceIndex: 1.35, reputation: 65, crafts: ['patisserie'], openDays: SIX_DAYS },
  pains_co: { id: 'pains_co', name: 'Pains & Co', style: 'chaîne', quality: 0.75, priceIndex: 0.95, reputation: 50, crafts: ['pain', 'patisserie'], openDays: ALL_WEEK },
  snack_express: { id: 'snack_express', name: 'Snack Express', style: 'snack', quality: 0.6, priceIndex: 0.85, reputation: 45, crafts: ['pain'], openDays: [0, 1, 2, 3, 4] },
  superette: { id: 'superette', name: 'Supérette du campus', style: 'supermarché', quality: 0.5, priceIndex: 0.75, reputation: 40, crafts: ['pain', 'patisserie'], openDays: ALL_WEEK },
  relais_gare: { id: 'relais_gare', name: 'Relais Gare', style: 'chaîne', quality: 0.65, priceIndex: 1.1, reputation: 45, crafts: ['pain', 'patisserie'], openDays: ALL_WEEK },
};
