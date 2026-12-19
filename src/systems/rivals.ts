// §8 — Concurrents : parts de marché mensuelles, prix, promotions, fermetures, remplacements.
import type { DistrictId, GameState, RivalId, RivalState } from '../core/types';
import { RIVALS } from '../content/districts';

const REPLACE_AFTER = 182;

export const rivalsIn = (s: GameState, district: DistrictId): RivalState[] => s.rivals.filter(r => r.district === district && r.closedSince === null);

/** Fixe directement la part du mois écoulé (tests, ou calcul externe). */
export function recordShares(s: GameState, shares: Partial<Record<RivalId, number>>): GameState {
  return { ...s, rivals: s.rivals.map(r => (shares[r.id] !== undefined && r.closedSince === null ? { ...r, monthCustomers: shares[r.id]!, monthVisitors: 1 } : r)) };
}

/** Cumule les clients du jour de chaque concurrent d'un quartier. */
export function accumulateRivals(s: GameState, district: DistrictId, customers: Partial<Record<RivalId, number>>, visitors: number): GameState {
  if (visitors <= 0) return s;
  return {
    ...s, rivals: s.rivals.map(r => (r.district === district && r.closedSince === null
      ? { ...r, monthCustomers: (r.monthCustomers ?? 0) + (customers[r.id] ?? 0), monthVisitors: (r.monthVisitors ?? 0) + visitors }
      : r)),
  };
}

export function monthlyRivals(s: GameState, rng: () => number): GameState {
  return {
    ...s, rivals: s.rivals.map(r0 => {
      const def = RIVALS[r0.id];
      if (r0.closedSince !== null) {
        if (s.day - r0.closedSince < REPLACE_AFTER) return r0;
        return rng() < 0.5
          ? { ...r0, closedSince: null, priceIndex: def.priceIndex, reputation: def.reputation, promoUntil: null, shareHistory: [], lowMonths: 0, monthCustomers: 0, monthVisitors: 0 }
          : { ...r0, closedSince: s.day };
      }
      if (!r0.monthVisitors) return r0;
      const share = (r0.monthCustomers ?? 0) / r0.monthVisitors;
      const prev = r0.shareHistory[r0.shareHistory.length - 1];
      const r: RivalState = { ...r0, shareHistory: [...r0.shareHistory, Math.round(share * 10000) / 10000].slice(-12), monthCustomers: 0, monthVisitors: 0 };
      if (prev !== undefined) {
        if (share < prev * 0.9) {
          if (rng() < 0.5) r.priceIndex = Math.max(0.7, round2(r.priceIndex - 0.05));
          else r.promoUntil = s.day + 14;
        } else if (share > prev) r.priceIndex = Math.min(def.priceIndex + 0.2, round2(r.priceIndex + 0.03));
      }
      r.lowMonths = share < 0.05 ? r.lowMonths + 1 : 0;
      if (r.lowMonths >= 3) r.closedSince = s.day;
      return r;
    }),
  };
}

function round2(x: number) { return Math.round(x * 100) / 100; }
