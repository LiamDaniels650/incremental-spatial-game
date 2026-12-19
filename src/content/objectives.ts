// §15 — Journal : missions dans l'ordre. Les compteurs `flags.*` sont tenus par les systèmes (voir ledger).
import { dayOf } from '../core/calendar';
import type { GameState } from '../core/types';
import type { ObjectiveDef } from './types';

const maxRep = (s: GameState) => Math.max(0, ...s.shops.map(sh => sh.reputation));
const bestMonth = (s: GameState) => Math.max(0, ...s.months.map(m => m.revenue));
const realShops = (s: GameState) => s.shops.filter(sh => sh.id !== 'marche');
const paidStaff = (s: GameState) => s.staff.filter(e => e.salary > 0).length;
const afterShop = (s: GameState, m: GameState['months'][number]) => s.flags.boutique_jour !== undefined && dayOf(m.year, m.month, 1) >= s.flags.boutique_jour;
const monthRevenue = (target: number): ObjectiveDef => ({
  text: `Réaliser ${target.toLocaleString('fr-FR')} € de chiffre d'affaires sur un mois`,
  check: s => bestMonth(s) >= target,
  progress: s => [Math.min(target, Math.max(bestMonth(s), s.monthDraft.revenue)), target],
});

/** Valorisation §13 (même formule que systems/finance.valuation). */
export function valuation(s: GameState): number {
  const last = s.months.slice(-3);
  const mean = last.length ? last.reduce((a, m) => a + m.result, 0) / last.length : 0;
  const debts = s.loans.reduce((a, l) => a + l.remaining, 0);
  return Math.max(0, 36 * mean) + s.cash - debts;
}

export const OBJECTIVES: ObjectiveDef[] = [
  { text: 'Préparer votre première fournée (plan de production d\u2019au moins 20 produits)', check: s => s.shops.some(sh => Object.values(sh.plan).reduce((a, q) => a + (q ?? 0), 0) >= 20) },
  { text: 'Vendre au marché pour la première fois', check: s => s.stats.marketDays >= 1, reward: { cash: 50 } },
  { text: 'Gagner de l\u2019argent sur une journée de marché', check: s => (s.flags.marche_rentable ?? 0) > 0 },
  { text: 'Commander des ingrédients au grossiste', check: s => (s.flags.commande_grossiste ?? 0) > 0, reward: { cash: 30 } },
  { text: 'Vendre 500 produits au total', check: s => s.stats.sold >= 500, reward: { cash: 100 }, progress: s => [Math.min(500, s.stats.sold), 500] },
  { text: 'Apprendre une recette', check: s => s.trainings.length >= 1 },
  { text: 'Atteindre 60 de réputation', check: s => maxRep(s) >= 60, reward: { cash: 100 }, progress: s => [Math.min(60, Math.round(maxRep(s))), 60] },
  { text: 'Acheter un équipement', check: s => (s.flags.equipement_achete ?? 0) > 0 },
  monthRevenue(1000),
  { text: 'Mettre de côté 8 000 € (prêt compris)', check: s => s.cash >= 8000 || s.stage >= 2, progress: s => [Math.min(8000, Math.max(0, s.cash)), 8000] },
  { text: 'Ouvrir votre boutique', check: s => s.stage >= 2, reward: { cash: 500 } },
  { text: 'Embaucher votre premier employé', check: s => paidStaff(s) >= 1 },
  { text: 'Passer un mois sans finir à découvert', check: s => s.months.some(m => afterShop(s, m) && m.minCash >= 0), reward: { cash: 300 } },
  { text: 'Atteindre un mois rentable', check: s => s.months.some(m => afterShop(s, m) && m.result > 0) },
  { text: 'Monter un employé au niveau suivant', check: s => (s.flags.promotions ?? 0) > 0, reward: { cash: 200 } },
  { text: 'Ouvrir 6 jours sur 7', check: s => realShops(s).some(sh => sh.openDays.filter(Boolean).length >= 6) },
  { text: 'Proposer 6 produits différents', check: s => s.shops.some(sh => Object.values(sh.plan).filter(q => (q ?? 0) > 0).length >= 6), reward: { cash: 300 } },
  { text: 'Atteindre 70 de réputation', check: s => maxRep(s) >= 70, progress: s => [Math.min(70, Math.round(maxRep(s))), 70] },
  { ...monthRevenue(10000), reward: { cash: 500 } },
  { text: 'Avoir 3 employés', check: s => paidStaff(s) >= 3, progress: s => [Math.min(3, paidStaff(s)), 3] },
  { text: 'Atteindre 25 % de part de marché dans votre quartier', check: s => (s.history[s.history.length - 1]?.byShop ?? []).some(b => b.shopId !== 'marche' && b.share >= 0.25), reward: { cash: 500 } },
  monthRevenue(20000),
  { text: 'Créer votre société', check: s => s.stage >= 3, reward: { cash: 1000 } },
  { text: 'Ouvrir une deuxième boutique', check: s => realShops(s).length >= 2 },
  { text: 'Embaucher un gérant', check: s => s.staff.some(e => e.role === 'gerant'), reward: { cash: 1000 } },
  { text: 'Ouvrir le laboratoire central', check: s => s.lab !== null },
  { text: 'Signer un contrat d\u2019entreprise', check: s => s.contracts.length >= 1 || (s.flags.contrats_signes ?? 0) > 0, reward: { cash: 2000 } },
  { text: 'Avoir 10 employés', check: s => paidStaff(s) >= 10, progress: s => [Math.min(10, paidStaff(s)), 10] },
  { text: 'Ouvrir une troisième boutique', check: s => realShops(s).length >= 3, reward: { cash: 3000 } },
  monthRevenue(100000),
  { text: 'Lever des fonds', check: s => s.investors.length >= 1 },
  { text: 'Atteindre une valorisation de 1 000 000 €', check: s => valuation(s) >= 1_000_000, reward: { cash: 5000 }, progress: s => [Math.max(0, Math.min(1_000_000, Math.round(valuation(s)))), 1_000_000] },
];

export const OBJECTIVES_DONE = 'Votre entreprise a tout d\u2019une grande. La suite arrive avec l\u2019étape Groupe.';
