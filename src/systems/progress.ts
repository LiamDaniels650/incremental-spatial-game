// §15–§16 — Journal (missions dans l'ordre) et succès ; compteurs tenus au fil des jours.
import { dateOf, isFirstOfMonth } from '../core/calendar';
import { roundCents } from '../core/format';
import type { DayReport, GameState, IngredientId } from '../core/types';
import { ACHIEVEMENTS } from '../content/achievements';
import { OBJECTIVES } from '../content/objectives';
import type { ObjectiveDef } from '../content/types';
import { displayQuality, perceived } from './quality';

/** Ingrédients qui existent en gamme bio ou premium (§3) : ceux que « Que du bon » regarde. */
const UPGRADABLE: IngredientId[] = ['farine', 'levure', 'beurre', 'creme', 'lait', 'chocolat', 'amandes'];

export function currentObjective(s: GameState): ObjectiveDef | null {
  return OBJECTIVES[s.objectiveIndex] ?? null;
}

function trackCounters(s: GameState, report?: DayReport): GameState {
  const flags = { ...s.flags };
  if (report) {
    const open = report.byShop.filter(r => r.open);
    if (report.byShop.some(r => r.thrown > 0)) flags.joursSansGaspi = 0;
    else if (open.length > 0) flags.joursSansGaspi = (flags.joursSansGaspi ?? 0) + 1;
    const d = dateOf(report.day);
    if (d.month === 12 && d.dayOfMonth >= 18 && d.dayOfMonth <= 24) {
      if (flags.noelYear !== d.year) { flags.noelYear = d.year; flags.noelSum = 0; }
      flags.noelSum = roundCents((flags.noelSum ?? 0) + report.revenue);
      flags.noelMax = Math.max(flags.noelMax ?? 0, flags.noelSum);
    }
  }
  // meilleure qualité d'un produit frais en vitrine
  for (const shop of s.shops) {
    for (const lots of Object.values(shop.stock)) {
      for (const l of lots ?? []) if (l.qty > 0 && l.made === s.day - 1) flags.meilleureQualite = Math.max(flags.meilleureQualite ?? 0, displayQuality(l.q * perceived(shop)));
    }
  }
  // « Que du bon » : un mois entier de production sans lot standard des ingrédients améliorables
  const standard = UPGRADABLE.some(i => (s.ingredients[i] ?? []).some(l => l.qty > 0 && l.tier === 'standard'));
  if (isFirstOfMonth(s.day)) {
    const last = s.months[s.months.length - 1];
    if (flags.premiumMonth !== undefined && !flags.premiumKo && last && last.produced > 0) flags.moisPremium = (flags.moisPremium ?? 0) + 1;
    flags.premiumMonth = s.day;
    flags.premiumKo = 0;
  }
  if (standard || flags.premiumMonth === undefined) flags.premiumKo = 1;
  return { ...s, flags };
}

/** Au plus une mission par jour ; tous les succès remplis ; récompenses en argent. */
export function checkProgress(s: GameState, report?: DayReport): GameState {
  let out = trackCounters(s, report);
  const obj = currentObjective(out);
  if (obj && obj.check(out)) {
    out = { ...out, objectiveIndex: out.objectiveIndex + 1, cash: roundCents(out.cash + (obj.reward?.cash ?? 0)) };
  }
  const earned = ACHIEVEMENTS.filter(a => !out.achievements.includes(a.id) && a.check(out, report)).map(a => a.id);
  if (earned.length) out = { ...out, achievements: [...out.achievements, ...earned] };
  return out;
}

export function newlyEarned(prev: GameState, next: GameState): string[] {
  return next.achievements.filter(a => !prev.achievements.includes(a));
}
