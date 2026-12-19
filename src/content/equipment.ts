import type { EquipmentId, MarketingId } from '../core/types';
import type { EquipmentDef, MarketingDef } from './types';

export const EQUIPMENT: Record<EquipmentId, EquipmentDef> = {
  four_domestique: { id: 'four_domestique', name: 'Four de cuisine', category: 'four', price: 0, stage: 1, ovenCapacity: 150, description: '150 places de four par jour.' },
  four_ventile: { id: 'four_ventile', name: 'Four ventilé pro', category: 'four', price: 2500, stage: 1, ovenCapacity: 600, description: '600 places de four par jour.' },
  four_sole: { id: 'four_sole', name: 'Four à sole', category: 'four', price: 9000, stage: 2, ovenCapacity: 1800, qualityFactor: { craft: 'pain', factor: 1.05 }, description: '1 800 places par jour, pain un peu meilleur.' },
  four_rotatif: { id: 'four_rotatif', name: 'Four rotatif', category: 'four', price: 25000, stage: 3, ovenCapacity: 5000, description: '5 000 places de four par jour.' },
  petrin: { id: 'petrin', name: 'Pétrin', category: 'petrin', price: 1800, stage: 1, timeFactors: [{ craft: 'pain', factor: 0.85 }], description: 'Pain 15 % plus rapide à faire.' },
  petrin_batteur: { id: 'petrin_batteur', name: 'Pétrin-batteur', category: 'petrin', price: 4500, stage: 2, timeFactors: [{ craft: 'pain', factor: 0.85 }, { craft: 'patisserie', factor: 0.9 }], description: 'Pain 15 % et pâtisserie 10 % plus rapides.' },
  laminoir: { id: 'laminoir', name: 'Laminoir', category: 'laminoir', price: 3500, stage: 2, timeFactors: [{ products: ['croissant', 'pain_choc', 'plateau'], factor: 0.75 }], description: 'Viennoiseries 25 % plus rapides.' },
  vitrine: { id: 'vitrine', name: 'Vitrine', category: 'vitrine', price: 1200, stage: 2, perceived: 1.05, description: 'Les produits paraissent 5 % meilleurs.' },
  vitrine_froide: { id: 'vitrine_froide', name: 'Vitrine réfrigérée', category: 'vitrine', price: 4000, stage: 2, perceived: 1.1, shelfBonus: { craft: 'patisserie', days: 1 }, description: 'Produits 10 % plus beaux, pâtisseries gardées un jour de plus.' },
  chambre_froide: { id: 'chambre_froide', name: 'Chambre froide', category: 'froid', price: 6000, stage: 2, shelfBonus: { days: 1 }, description: 'Tout se garde un jour de plus ; crème, lait et fruits 14 jours.' },
  caisse_rapide: { id: 'caisse_rapide', name: 'Caisse rapide', category: 'caisse', price: 900, stage: 2, service: 1.2, description: 'Service 20 % plus rapide.' },
  logiciel: { id: 'logiciel', name: 'Logiciel de caisse', category: 'logiciel', price: 800, stage: 2, suggestions: true, description: 'Historique des ventes et plan de production suggéré.' },
};

export const RESALE_RATE = 0.3;

export const MARKETING: Record<MarketingId, MarketingDef> = {
  flyers: { id: 'flyers', name: 'Flyers', price: 80, stage: 1, description: 'Attire plus de monde dans le quartier pendant 14 jours.' },
  journal: { id: 'journal', name: 'Annonce dans le journal local', price: 600, stage: 2, description: 'Grosse visibilité pendant 7 jours.' },
  panneau: { id: 'panneau', name: 'Panneau publicitaire', price: 300, stage: 2, description: 'Visibilité permanente, 300 € par mois.' },
  reseaux: { id: 'reseaux', name: 'Réseaux sociaux', price: 0, stage: 1, description: 'Une heure par jour du fondateur : attire gourmets et étudiants.' },
  degustation: { id: 'degustation', name: 'Dégustation gratuite', price: 0, stage: 1, description: 'Offre 30 produits : réputation +3.' },
  fidelite: { id: 'fidelite', name: 'Carte de fidélité', price: 200, stage: 2, description: 'Les habitués comptent double ; coûte 3 % du chiffre d’affaires.' },
};

export const MARKETING_EFFECT = { flyers: { value: 0.3, days: 14 }, journal: { value: 0.4, days: 7 }, panneau: 0.2, reseaux: 0.15, degustationProducts: 30, degustationReputation: 3, fideliteShare: 0.03 } as const;
