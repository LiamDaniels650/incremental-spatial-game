// §16 — Succès. Les compteurs `flags.*` sont tenus par les systèmes (voir ledger).
import { dateOf } from '../core/calendar';
import type { GameState } from '../core/types';
import type { AchievementDef } from './types';

const f = (s: GameState, k: string) => s.flags[k] ?? 0;
const a = (id: string, name: string, description: string, check: AchievementDef['check']): AchievementDef => ({ id, name, description, check });

export const ACHIEVEMENTS: AchievementDef[] = [
  a('premiere_vente', 'Premier client', 'Vendre un premier produit', s => s.stats.sold >= 1),
  a('ventes_10k', 'Pilier du quartier', 'Vendre 10 000 produits', s => s.stats.sold >= 10000),
  a('ventes_100k', 'Institution', 'Vendre 100 000 produits', s => s.stats.sold >= 100000),
  a('zero_gaspi', 'Zéro gaspi', 'Sept jours ouverts de suite sans rien jeter', s => f(s, 'joursSansGaspi') >= 7),
  a('rupture', 'Victime du succès', 'Tout vendre avant midi un jour de 200 clients', (_s, r) => !!r?.byShop.some(b => b.customers >= 200 && b.soldOutAt !== null && b.soldOutAt <= 1)),
  a('qualite_9', 'Meilleur ouvrier', 'Un produit à 9/10 de qualité', s => f(s, 'meilleureQualite') >= 9),
  a('reputation_90', 'Adorée du quartier', 'Atteindre 90 de réputation', s => s.shops.some(sh => sh.reputation >= 90)),
  a('burnout', 'Il faut savoir s\u2019arrêter', 'Subir un burn-out', s => s.stats.burnouts >= 1),
  a('repos', 'Équilibre', 'Un mois sans journée de plus de 10 h, boutique ouverte', s => s.stage >= 2 && s.months.some(m => m.revenue > 0 && m.maxFounderHours <= 10)),
  a('equipe_soudee', 'Équipe soudée', 'Moral moyen ≥ 80 avec au moins 5 employés', s => s.staff.length >= 5 && s.staff.reduce((x, e) => x + e.morale, 0) / s.staff.length >= 80),
  a('formateur', 'Formateur', 'Un apprenti devient boulanger ou pâtissier', s => f(s, 'apprentisFormes') >= 1),
  a('sans_dette', 'Sans dette', 'Atteindre l\u2019étape 3 sans prêt bancaire', s => s.stage >= 3 && s.loansTaken.length === 0),
  a('effet_levier', 'Effet de levier', 'Trois prêts en cours', s => s.loans.length >= 3),
  a('phenix', 'Phénix', 'Atteindre l\u2019étape 2 après une liquidation', s => s.liquidations >= 1 && s.stage >= 2),
  a('sauvetage', 'Rescapé', 'Sortir d\u2019une procédure de sauvegarde', s => f(s, 'sauvegardeSortie') >= 1),
  a('noel', 'Esprit de Noël', '5 000 € de chiffre d\u2019affaires du 18 au 24 décembre', s => f(s, 'noelMax') >= 5000),
  a('galette', 'Roi de la galette', '300 galettes vendues en un mois de janvier', s => s.months.some(m => m.month === 1 && (m.sales.galette ?? 0) >= 300) || (dateOf(s.day).month === 1 && (s.monthDraft.sales.galette ?? 0) >= 300)),
  a('mariage', 'Pièce montée', 'Honorer une commande de mariage', s => f(s, 'mariages') >= 1),
  a('monopole', 'Seul en ville', 'Être le seul boulanger d\u2019un quartier', s => s.stage >= 2 && s.shops.some(sh => sh.id !== 'marche' && !s.rivals.some(r => r.district === sh.district && r.closedSince === null))),
  a('trois_boutiques', 'Petite chaîne', 'Trois boutiques ouvertes', s => s.shops.filter(sh => sh.id !== 'marche').length >= 3),
  a('contrats_3', 'Fournisseur officiel', 'Trois contrats d\u2019entreprise en même temps', s => s.contracts.length >= 3),
  a('chiffre_1m', 'Million', '1 000 000 € de chiffre d\u2019affaires au total', s => s.stats.revenue >= 1_000_000),
  a('annee', 'Premier anniversaire', 'Un an d\u2019activité', s => s.stats.daysPlayed >= 365),
  a('cinq_ans', 'Cinq ans déjà', 'Cinq ans d\u2019activité', s => s.stats.daysPlayed >= 1826),
  a('premium', 'Que du bon', 'Un mois entier avec des ingrédients bio ou premium', s => f(s, 'moisPremium') >= 1),
  a('defis_6', 'Toujours plus', 'Réussir 6 défis du mois', s => f(s, 'challengesWon') >= 6),
];
