// §12 — Contrats d'entreprise (étape 3).
import { dateOf } from '../core/calendar';
import { roundCents } from '../core/format';
import type { Contract, GameState, ProductId } from '../core/types';
import { PRODUCTS } from '../content/products';
import { CONTRACT_TEMPLATES } from '../content/stages';
import { productQty, takeProduct } from './inventory';

const DURATION = 91;

const unlocked = (s: GameState, p: ProductId) => s.recipes.includes(p) || (!PRODUCTS[p].unlock.training && (PRODUCTS[p].unlock.stage ?? 1) <= s.stage);

export function monthlyOffers(s: GameState, rng: () => number): GameState {
  if (s.stage < 3) return { ...s, contractOffers: [] };
  const n = Math.min(2, Math.floor(rng() * 3));
  const taken = new Set(s.contracts.map(c => c.client));
  const pool = CONTRACT_TEMPLATES.filter(t => !taken.has(t.client) && unlocked(s, t.product));
  const offers: Contract[] = [];
  for (let k = 0; k < n && pool.length > 0; k++) {
    const t = pool.splice(Math.min(pool.length - 1, Math.floor(rng() * pool.length)), 1)[0];
    const price = roundCents(PRODUCTS[t.product].refPrice * (0.8 + 0.2 * rng()));
    offers.push({ id: `k${s.day}-${k}`, client: t.client, product: t.product, perDay: t.perDay, price, until: s.day + DURATION, penalty: roundCents(2 * t.perDay * price), schoolOnly: t.schoolOnly });
  }
  return { ...s, contractOffers: offers };
}

export function acceptContract(s: GameState, id: string): GameState {
  const o = s.contractOffers.find(c => c.id === id);
  if (!o) return s;
  return { ...s, contracts: [...s.contracts, o], contractOffers: s.contractOffers.filter(c => c.id !== id), flags: { ...s.flags, contrats_signes: (s.flags.contrats_signes ?? 0) + 1 } };
}

const workday = (s: GameState) => dateOf(s.day).weekday <= 4;
const school = (s: GameState) => ![7, 8].includes(dateOf(s.day).month);

/** Livraisons du jour, prises sur le stock avant les clients. Une livraison incomplète n'est pas faite et coûte la pénalité. */
export function deliverContracts(s: GameState, shopId: string) {
  let state: GameState = { ...s, contracts: s.contracts.filter(c => s.day < c.until) };
  let delivered = 0, missed = 0, revenue = 0, penalties = 0;
  let shop = state.shops.find(sh => sh.id === shopId);
  if (shop && workday(state)) {
    for (const c of state.contracts) {
      if (c.schoolOnly && !school(state)) continue;
      if (productQty(shop, c.product) >= c.perDay) {
        shop = takeProduct(shop, c.product, c.perDay, state.day).shop;
        delivered += c.perDay;
        revenue += c.perDay * c.price;
      } else {
        missed += 1;
        penalties += c.penalty;
      }
    }
  }
  revenue = roundCents(revenue);
  penalties = roundCents(penalties);
  if (shop) state = { ...state, shops: state.shops.map(sh => (sh.id === shopId ? shop! : sh)) };
  state = {
    ...state, cash: roundCents(state.cash + revenue - penalties),
    stats: { ...state.stats, sold: state.stats.sold + delivered, revenue: roundCents(state.stats.revenue + revenue) },
    monthDraft: { ...state.monthDraft, revenue: roundCents(state.monthDraft.revenue + revenue), other: roundCents(state.monthDraft.other + penalties) },
  };
  return { state, delivered, missed, revenue, penalties };
}
