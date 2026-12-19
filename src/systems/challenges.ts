// §19 — Défis du mois.
import { dateOf } from '../core/calendar';
import { roundCents } from '../core/format';
import type { Challenge, DayReport, GameState, MonthReport, ProductId, SegmentId } from '../core/types';
import { PRODUCTS } from '../content/products';
import { SEGMENTS } from '../content/segments';
import { CHALLENGE_TEMPLATES } from '../content/stages';
import { isUnlocked } from './actions';
import { sellable } from './customers';

function pick<T>(xs: readonly T[], rng: () => number): T { return xs[Math.min(xs.length - 1, Math.floor(rng() * xs.length))]; }

type Draft = Omit<Challenge, 'progress' | 'failed' | 'month'>;

function candidates(s: GameState, last: MonthReport, rng: () => number): Record<string, () => Draft | null> {
  const st = s.stage;
  const products = s.recipes.filter(p => isUnlocked(s, p) && sellable(s, p) && !PRODUCTS[p].contractOnly);
  return {
    volume: () => {
      const sold = products.filter(p => (last.sales[p] ?? 0) > 0);
      if (!sold.length) return null;
      const p = pick(sold, rng);
      const target = Math.max(100, Math.ceil(1.3 * (last.sales[p] ?? 0)));
      return { template: 'volume', product: p, target, text: `Vendre ${target} ${PRODUCTS[p].plural} ce mois-ci`, reward: { cash: roundCents(15 * PRODUCTS[p].refPrice * 10) } };
    },
    nouveau: () => {
      const rare = products.filter(p => (last.sales[p] ?? 0) < 50);
      if (!rare.length) return null;
      const p = pick(rare, rng);
      const target = st === 1 ? 100 : 150;
      return { template: 'nouveau', product: p, target, text: `Faire découvrir vos ${PRODUCTS[p].plural} : en vendre ${target}`, reward: { reputation: 5 } };
    },
    gaspi: () => (last.produced > 0 ? { template: 'gaspi', target: 0.03, text: 'Moins de 3 % d\u2019invendus jetés', reward: { cash: 300 * st } } : null),
    qualite: () => ({ template: 'qualite', target: 8, text: 'Tenir 8/10 de qualité moyenne', reward: { reputation: 5 } }),
    clientele: () => {
      const segs = (Object.keys(last.segments) as SegmentId[]).filter(id => (last.segments[id] ?? 0) > 0);
      if (!segs.length) return null;
      const id = pick(segs, rng);
      const target = Math.max(100, Math.ceil(1.25 * (last.segments[id] ?? 0)));
      return { template: 'clientele', segment: id, target, text: `Attirer ${target} clients « ${SEGMENTS[id].name.toLowerCase()} »`, reward: { cash: 400 * st } };
    },
    equipe: () => (s.staff.length > 0 ? { template: 'equipe', target: 70, text: 'Garder le moral de l\u2019équipe au-dessus de 70 tout le mois', reward: { cash: 500 * st } } : null),
    marge: () => (last.revenue > 0 ? { template: 'marge', target: 0.25, text: 'Dégager 25 % de marge ce mois-ci', reward: { cash: 600 * st } } : null),
    ponctualite: () => ({ template: 'ponctualite', target: 3, text: 'Honorer au moins 3 commandes de clients, sans en manquer une', reward: { reputation: 5 } }),
  };
}

export function newChallenge(s: GameState, rng: () => number): GameState {
  const last = s.months[s.months.length - 1];
  if (!last) return { ...s, challenge: null };
  const makers = candidates(s, last, rng);
  const pool = CHALLENGE_TEMPLATES.filter(t => t.minStage <= s.stage);
  const first = Math.floor(rng() * pool.length);
  for (let k = 0; k < pool.length; k++) {
    const draft = makers[pool[(first + k) % pool.length].id]?.();
    if (draft) return { ...s, challenge: { ...draft, progress: 0, failed: false, month: dateOf(s.day).month } };
  }
  return { ...s, challenge: null };
}

const avgQuality = (m: Pick<MonthReport, 'qualitySum' | 'qualityCount'>) => (m.qualityCount > 0 ? Math.min(10, (m.qualitySum / m.qualityCount) * 6) : 0);
const meanMorale = (s: GameState) => (s.staff.length ? s.staff.reduce((a, e) => a + e.morale, 0) / s.staff.length : 100);

function measure(c: Challenge, m: MonthReport): number {
  switch (c.template) {
    case 'volume': case 'nouveau': return m.sales[c.product as ProductId] ?? 0;
    case 'gaspi': return m.produced > 0 ? m.thrown / m.produced : 0;
    case 'qualite': return Math.round(avgQuality(m) * 10) / 10;
    case 'clientele': return Math.round(m.segments[c.segment as SegmentId] ?? 0);
    case 'marge': return m.revenue > 0 ? (m.revenue - m.ingredients - m.wages - m.rent - m.other) / m.revenue : 0;
    case 'ponctualite': return m.ordersDone;
    default: return c.progress;
  }
}

export function updateChallenge(s: GameState, _report: DayReport): GameState {
  const c = s.challenge;
  if (!c) return s;
  const next = { ...c, progress: c.template === 'equipe' ? Math.round(meanMorale(s)) : measure(c, s.monthDraft) };
  if (c.template === 'equipe' && meanMorale(s) < c.target) next.failed = true;
  if (c.template === 'ponctualite' && s.monthDraft.ordersMissed > 0) next.failed = true;
  return { ...s, challenge: next };
}

function succeeded(c: Challenge, m: MonthReport, s: GameState): boolean {
  if (c.failed) return false;
  const v = measure(c, m);
  switch (c.template) {
    case 'gaspi': return m.produced > 0 && v <= c.target + 1e-9;
    case 'marge': return m.revenue > 0 && v >= c.target;
    case 'equipe': return s.staff.length > 0;
    case 'ponctualite': return v >= c.target && m.ordersMissed === 0;
    default: return v >= c.target;
  }
}

/** À appeler le 1er du mois, après la clôture du mois écoulé. */
export function settleChallenge(s: GameState): GameState {
  const c = s.challenge;
  const m = s.months[s.months.length - 1];
  if (!c || !m) return { ...s, challenge: null };
  if (!succeeded(c, m, s)) return { ...s, challenge: null, flags: { ...s.flags, dernierDefi: 0 } };
  return {
    ...s, challenge: null,
    cash: roundCents(s.cash + (c.reward.cash ?? 0)),
    shops: c.reward.reputation ? s.shops.map(sh => ({ ...sh, reputation: Math.min(100, sh.reputation + c.reward.reputation!) })) : s.shops,
    flags: { ...s.flags, challengesWon: (s.flags.challengesWon ?? 0) + 1, dernierDefi: 1 },
  };
}
