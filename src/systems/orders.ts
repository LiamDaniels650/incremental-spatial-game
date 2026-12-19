// §18 — Commandes de clients : offres, acceptation, retrait.
import { dateOf } from '../core/calendar';
import { roundCents } from '../core/format';
import type { CustomerOrder, GameState, ProductId } from '../core/types';
import { PRODUCTS } from '../content/products';
import { CUSTOMER_ORDER_QTY, ORDER_RULES } from '../content/stages';
import { FIRST_NAMES, LAST_NAMES } from '../content/staff';
import { productQty, takeProduct } from './inventory';

const HIGH_VALUE: ProductId[] = ['tarte', 'gateau', 'macarons', 'eclair'];
const BULK: ProductId[] = ['croissant', 'pain_choc'];

function pick<T>(xs: readonly T[], rng: () => number): T { return xs[Math.min(xs.length - 1, Math.floor(rng() * xs.length))]; }

export function rollCustomerOrder(s: GameState, rng: () => number): GameState {
  const offers = s.orderOffers.filter(o => o.due - 1 > s.day);
  const base = { ...s, orderOffers: offers };
  if (s.stage < 2 || offers.length + s.customerOrders.length >= ORDER_RULES.maxPending) return base;
  if (rng() >= ORDER_RULES.chance) return base;
  const high = HIGH_VALUE.filter(p => s.recipes.includes(p));
  if (dateOf(s.day).month === 1 && s.recipes.includes('galette')) high.push('galette');
  const pool = high.length ? high : BULK.filter(p => s.recipes.includes(p));
  if (pool.length === 0) return base;
  const product = pick(pool, rng);
  const [lo, hi] = CUSTOMER_ORDER_QTY[product] ?? [1, 4];
  const qty = lo + Math.floor(rng() * (hi - lo + 1));
  const due = s.day + ORDER_RULES.minLead + Math.floor(rng() * (ORDER_RULES.maxLead - ORDER_RULES.minLead + 1));
  const price = roundCents(PRODUCTS[product].refPrice * (1 + 0.3 * rng()));
  const order: CustomerOrder = { id: `o${s.day}`, client: `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`, product, qty, due, price };
  return { ...base, orderOffers: [...offers, order] };
}

export function acceptOrder(s: GameState, id: string): GameState {
  const o = s.orderOffers.find(x => x.id === id);
  return o ? { ...s, customerOrders: [...s.customerOrders, o], orderOffers: s.orderOffers.filter(x => x.id !== id) } : s;
}

export function declineOrder(s: GameState, id: string): GameState {
  return { ...s, orderOffers: s.orderOffers.filter(x => x.id !== id) };
}

/** Commandes à retirer aujourd'hui (ou en retard), prises sur le stock avant les clients. */
export function fulfilOrders(s: GameState, shopId: string) {
  const due = s.customerOrders.filter(o => o.due <= s.day);
  let shop = s.shops.find(sh => sh.id === shopId);
  if (due.length === 0 || !shop) return { state: s, fulfilled: 0, missed: 0, revenue: 0 };
  let fulfilled = 0, missed = 0, revenue = 0, penalties = 0, rep = 0, sold = 0, weddings = 0;
  for (const o of due) {
    if (productQty(shop, o.product) >= o.qty) {
      shop = takeProduct(shop, o.product, o.qty, s.day).shop;
      fulfilled += 1; revenue += o.qty * o.price; rep += 2; sold += o.qty;
      if (o.wedding) weddings += 1;
    } else {
      missed += 1; rep -= o.repLoss ?? 5; penalties += o.penalty ?? 0;
    }
  }
  revenue = roundCents(revenue);
  shop = { ...shop, reputation: Math.max(0, Math.min(100, shop.reputation + rep)) };
  const md = s.monthDraft;
  const state: GameState = {
    ...s,
    shops: s.shops.map(sh => (sh.id === shopId ? shop! : sh)),
    customerOrders: s.customerOrders.filter(o => o.due > s.day),
    cash: roundCents(s.cash + revenue - penalties),
    stats: { ...s.stats, sold: s.stats.sold + sold, revenue: roundCents(s.stats.revenue + revenue) },
    monthDraft: { ...md, revenue: roundCents(md.revenue + revenue), other: roundCents(md.other + penalties), ordersDone: md.ordersDone + fulfilled, ordersMissed: md.ordersMissed + missed },
    flags: weddings ? { ...s.flags, mariages: (s.flags.mariages ?? 0) + weddings } : s.flags,
  };
  return { state, fulfilled, missed, revenue };
}
