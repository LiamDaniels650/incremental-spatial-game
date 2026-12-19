// Libellés et petites aides d'affichage.
import type { Slot } from '../core/types';

export const WEATHER: Record<string, string> = { beau: 'Beau temps', pluie: 'Pluie', canicule: 'Canicule', froid: 'Grand froid' };
export const SLOT_NAMES = ['Matin', 'Midi', 'Après-midi', 'Soir'] as const;
export const SLOT_TIMES = ['6 h – 10 h', '11 h – 14 h', '14 h – 18 h', '18 h – 20 h'] as const;
export const SLOTS: Slot[] = [0, 1, 2, 3];
export const WEEKDAYS_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'] as const;
export const WEEKDAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'] as const;
export const LIMITS: Record<string, string> = {
  oven: 'four plein', labor: 'pas assez de bras', ingredients: 'ingrédients manquants', personne: 'personne pour vendre', livraison: 'non livrée',
};
export const STAGE_NAMES = { 1: 'L\u2019étal', 2: 'La boutique', 3: 'La petite entreprise' } as const;

export type TabId = 'jour' | 'produits' | 'stocks' | 'equipe' | 'boutique' | 'finances' | 'journal' | 'options';
export const TABS: { id: TabId; label: string; minStage?: number }[] = [
  { id: 'jour', label: 'Journée' },
  { id: 'produits', label: 'Produits' },
  { id: 'stocks', label: 'Stocks' },
  { id: 'equipe', label: 'Équipe', minStage: 2 },
  { id: 'boutique', label: 'Boutique' },
  { id: 'finances', label: 'Finances' },
  { id: 'journal', label: 'Journal' },
  { id: 'options', label: 'Options' },
];

export const plural = (n: number, one: string, many: string) => `${n} ${Math.abs(n) >= 2 ? many : one}`;
export const qty = (n: number, unit: string) => `${n.toLocaleString('fr-FR', { maximumFractionDigits: unit === 'pièce' || unit === 'portion' ? 0 : 2 })} ${unit === 'pièce' ? (n >= 2 ? 'pièces' : 'pièce') : unit === 'portion' ? (n >= 2 ? 'portions' : 'portion') : unit}`;
