// §6–§8 — Visiteurs, choix de la boutique, achats, file d'attente, satisfaction, réputation.
import { dateOf } from '../core/calendar';
import { roundCents } from '../core/format';
import type { Craft, DistrictId, GameState, ProductId, RivalId, RivalState, SegmentId, Shop, Slot } from '../core/types';
import { DISTRICTS, RIVALS } from '../content/districts';
import { EQUIPMENT, MARKETING_EFFECT } from '../content/equipment';
import { PRODUCTS } from '../content/products';
import { SEGMENTS, SEGMENT_ORDER } from '../content/segments';
import type { SegmentDef } from '../content/types';
import { productQty, takeProduct } from './inventory';
import { marketingBonus } from './marketing';
import { lotQuality } from './quality';

export interface Seller { id: string; level: number; hours: [number, number, number, number] | number[]; smiling?: boolean }

export const SLOT_HOURS = [4, 3, 4, 2];
const SLOTS: Slot[] = [0, 1, 2, 3];
const CLOSED_RETURN = 0.3;
const WEATHER_VISITORS: Record<string, number> = { beau: 1, pluie: 0.85, canicule: 0.9, froid: 0.9 };
const LEAVER_SATISFACTION = 20;

const active = (s: GameState, kind: string) => s.effects.filter(e => e.kind === kind && (e.from ?? -Infinity) <= s.day && s.day < e.until);
const weekday = (s: GameState) => dateOf(s.day).weekday;

/** Visiteurs d'un groupe dans un quartier pour un créneau (effets de boutique exclus). */
export function visitors(s: GameState, district: DistrictId, segment: SegmentId, slot: Slot, rng: () => number): number {
  const seg = SEGMENTS[segment];
  const base = DISTRICTS[district].visitors[segment] ?? 0;
  if (base <= 0) return 0;
  const month = dateOf(s.day).month;
  const effects = active(s, 'visitors').filter(e => !e.shopId && (!e.district || e.district === district) && (!e.segment || e.segment === segment)).reduce((a, e) => a * e.value, 1);
  const noise = 0.9 + 0.2 * rng();
  return base * seg.days[weekday(s)] * seg.slots[slot] * (seg.seasonal[month] ?? 1) * (WEATHER_VISITORS[s.weather] ?? 1) * effects * noise;
}

export function utility(seg: SegmentDef, quality: number, priceIndex: number, reputation: number, marketing: number, loyalty: number): number {
  return seg.alpha * quality - seg.beta * Math.log(Math.max(0.01, priceIndex)) + (1.5 * (reputation - 50)) / 50 + marketing + 0.5 * loyalty;
}

/** Parts logit avec une option « ailleurs » de score 0 ; `weights` pondère exp(U) (couverture d'un concurrent). */
export function logitShares(us: number[], weights: number[] = us.map(() => 1)): number[] {
  const e = us.map((u, i) => Math.exp(u) * weights[i]);
  const d = 1 + e.reduce((a, x) => a + x, 0);
  return e.map(x => x / d);
}

export function productPrice(s: GameState, shop: Shop, product: ProductId): number {
  const f = active(s, 'price').filter(e => !e.shopId || e.shopId === shop.id).reduce((a, e) => a * e.value, 1);
  return (s.prices[product] ?? PRODUCTS[product].refPrice) * f;
}

export function sellable(s: GameState, product: ProductId): boolean {
  const def = PRODUCTS[product];
  return !def.contractOnly && (def.onlyMonth === undefined || def.onlyMonth === dateOf(s.day).month);
}

function weatherFactor(s: GameState, product: ProductId): number {
  if (s.weather === 'canicule') return product === 'sandwich' ? 1.2 : PRODUCTS[product].craft === 'pain' ? 0.8 : 1;
  if (s.weather === 'froid') return product === 'croissant' || product === 'pain_choc' ? 1.1 : 1;
  return 1;
}

export function purchaseProbability(s: GameState, seg: SegmentDef, product: ProductId, price: number): number {
  const item = seg.basket.find(b => b.product === product);
  if (!item) return 0;
  return Math.min(1, item.p * (price / PRODUCTS[product].refPrice) ** (-0.8 * seg.beta) * weatherFactor(s, product));
}

const offered = (s: GameState, shop: Shop, p: ProductId) => sellable(s, p) && productQty(shop, p) > 0;

/** Qualité vue du lot le plus ancien (celui qui sera vendu en premier). */
function frontQuality(s: GameState, shop: Shop, p: ProductId): number {
  const lot = [...(shop.stock[p] ?? [])].filter(l => l.qty > 0).sort((a, b) => a.made - b.made)[0];
  return lot ? lotQuality(shop, lot.q, s.day - lot.made) : 0.3;
}

function basketIndexes(s: GameState, shop: Shop, seg: SegmentDef): { quality: number; priceIndex: number } {
  let w = 0, q = 0, pw = 0, pi = 0;
  for (const b of seg.basket) {
    const weight = b.p * b.qty;
    w += weight;
    if (offered(s, shop, b.product)) {
      q += weight * frontQuality(s, shop, b.product);
      pw += weight;
      pi += weight * (productPrice(s, shop, b.product) / PRODUCTS[b.product].refPrice);
    } else q += weight * 0.3;
  }
  return { quality: w > 0 ? q / w : 0.3, priceIndex: pw > 0 ? pi / pw : 1 };
}

export function shopScore(s: GameState, shop: Shop, segment: SegmentId): number {
  const seg = SEGMENTS[segment];
  const { quality, priceIndex } = basketIndexes(s, shop, seg);
  const loyalty = shop.loyalty * (s.marketing.fidelite ? 2 : 1);
  return utility(seg, quality, priceIndex, shop.reputation, marketingBonus(s, shop.district, segment), loyalty);
}

export function rivalPriceIndex(s: GameState, r: RivalState): number {
  return r.priceIndex - (r.promoUntil !== null && s.day < r.promoUntil ? 0.15 : 0);
}

export function rivalScore(s: GameState, r: RivalState, segment: SegmentId): number {
  return utility(SEGMENTS[segment], RIVALS[r.id].quality, rivalPriceIndex(s, r), r.reputation, 0, 0);
}

function coverage(seg: SegmentDef, crafts: Craft[]): number {
  const total = seg.basket.reduce((a, b) => a + b.p * b.qty, 0);
  const mine = seg.basket.filter(b => crafts.includes(PRODUCTS[b.product].craft)).reduce((a, b) => a + b.p * b.qty, 0);
  return total > 0 ? mine / total : 0;
}

export function openRivals(s: GameState, district: DistrictId): RivalState[] {
  const wd = weekday(s);
  return s.rivals.filter(r => r.district === district && r.closedSince === null && RIVALS[r.id].openDays.includes(wd));
}

export function shares(s: GameState, shop: Shop, segment: SegmentId): { you: number; rivals: Partial<Record<RivalId, number>>; elsewhere: number } {
  const seg = SEGMENTS[segment];
  const rivals = openRivals(s, shop.district);
  const us = [shopScore(s, shop, segment), ...rivals.map(r => rivalScore(s, r, segment))];
  const sh = logitShares(us, [1, ...rivals.map(r => coverage(seg, RIVALS[r.id].crafts))]);
  const out: Partial<Record<RivalId, number>> = {};
  rivals.forEach((r, i) => { out[r.id] = sh[i + 1]; });
  return { you: sh[0], rivals: out, elsewhere: 1 - sh.reduce((a, x) => a + x, 0) };
}

export function serviceCapacity(_s: GameState, shop: Shop, slot: Slot, sellers: Seller[]): number {
  const caisse = shop.equipment.caisse ? EQUIPMENT[shop.equipment.caisse].service ?? 1 : 1;
  return sellers.reduce((a, v) => a + 30 * Math.max(0, v.hours[slot] ?? 0) * (0.8 + 0.1 * v.level), 0) * caisse * shop.serviceBoost;
}

/** Part des clients qui repartent quand la charge (clients / capacité) dépasse la patience du groupe. */
export function queueLeavers(load: number, patience: number): number {
  if (!(load > patience)) return 0;
  if (!Number.isFinite(load)) return 1;
  return 1 - patience / load;
}

export function openSlots(s: GameState, shop: Shop): boolean[] {
  const wd = weekday(s);
  const closedDay = active(s, 'closedDay').some(e => !e.shopId || e.shopId === shop.id);
  const mask = active(s, 'closedSlots').filter(e => !e.shopId || e.shopId === shop.id).reduce((a, e) => a | e.value, 0);
  return SLOTS.map(i => !closedDay && !!shop.openDays[wd] && shop.slots[i] && !(mask & (1 << i)));
}

export interface SaleResult {
  state: GameState; sales: Partial<Record<ProductId, number>>; revenue: number; customers: number; served: number; leftQueue: number;
  stockouts: number; satisfaction: number; bySegment: Partial<Record<SegmentId, number>>; leftBySegment: Partial<Record<SegmentId, number>>;
  soldOutAt: Slot | null; share: number; rivalCustomers: Partial<Record<RivalId, number>>; districtVisitors: number; qualitySold: number;
}

export function sellDay(s: GameState, shopId: string, sellers: Seller[], rng: () => number): SaleResult {
  const empty: SaleResult = { state: s, sales: {}, revenue: 0, customers: 0, served: 0, leftQueue: 0, stockouts: 0, satisfaction: 0, bySegment: {}, leftBySegment: {}, soldOutAt: null, share: 0, rivalCustomers: {}, districtVisitors: 0, qualitySold: 0 };
  let shop = s.shops.find(sh => sh.id === shopId);
  if (!shop) return empty;
  const open = openSlots(s, shop);
  if (!open.some(Boolean)) return empty;

  const segs = SEGMENT_ORDER.filter(id => (DISTRICTS[shop!.district].visitors[id] ?? 0) > 0);
  const shareBy = Object.fromEntries(segs.map(id => [id, shares(s, shop!, id)])) as Record<SegmentId, ReturnType<typeof shares>>;
  const priceIdx = Object.fromEntries(segs.map(id => [id, basketIndexes(s, shop!, SEGMENTS[id]).priceIndex])) as Record<SegmentId, number>;
  const shopVisitors = active(s, 'visitors').filter(e => e.shopId === shopId);

  // visiteurs par créneau, avec report de 30 % des créneaux fermés vers les créneaux ouverts
  const vis: Record<SegmentId, number[]> = {} as never;
  for (const id of segs) {
    const f = shopVisitors.filter(e => !e.segment || e.segment === id).reduce((a, e) => a * e.value, 1);
    const raw = SLOTS.map(i => visitors(s, shop!.district, id, i, rng) * f);
    const closed = raw.reduce((a, v, i) => a + (open[i] ? 0 : v), 0) * CLOSED_RETURN;
    const openShare = SLOTS.reduce<number>((a, i) => a + (open[i] ? SEGMENTS[id].slots[i] : 0), 0);
    vis[id] = raw.map((v, i) => (open[i] ? v + (openShare > 0 ? (closed * SEGMENTS[id].slots[i]) / openShare : 0) : 0));
  }

  const sales: Partial<Record<ProductId, number>> = {};
  const bySegment: Partial<Record<SegmentId, number>> = {};
  const leftBySegment: Partial<Record<SegmentId, number>> = {};
  const rivalCustomers: Partial<Record<RivalId, number>> = {};
  let revenue = 0, customers = 0, served = 0, left = 0, stockoutCustomers = 0, satSum = 0, qualitySum = 0, units = 0, districtVisitors = 0;
  let soldOutAt: Slot | null = null;
  const noon = active(s, 'noonBonus').reduce((a, e) => a + e.value, 0);

  for (const i of SLOTS) {
    if (!open[i]) continue;
    const segCustomers = {} as Record<SegmentId, number>;
    for (const id of segs) {
      districtVisitors += vis[id][i];
      segCustomers[id] = vis[id][i] * shareBy[id].you;
      for (const [r, x] of Object.entries(shareBy[id].rivals)) rivalCustomers[r as RivalId] = (rivalCustomers[r as RivalId] ?? 0) + vis[id][i] * (x ?? 0);
    }
    const total = segs.reduce((a, id) => a + segCustomers[id], 0);
    if (total <= 0) continue;
    const cap = serviceCapacity(s, shop, i, sellers);
    const load = cap > 0 ? total / cap : Infinity;
    const smile = sellers.filter(v => (v.hours[i] ?? 0) > 0);
    const smileShare = smile.length ? smile.filter(v => v.smiling).length / smile.length : 0;

    // demande par produit et par groupe
    const servedBy = {} as Record<SegmentId, number>;
    const demand = new Map<ProductId, Map<SegmentId, number>>();
    for (const id of segs) {
      const c = segCustomers[id];
      const gone = c * queueLeavers(load, SEGMENTS[id].patience);
      servedBy[id] = c - gone;
      leftBySegment[id] = (leftBySegment[id] ?? 0) + gone;
      for (const b of SEGMENTS[id].basket) {
        if (!sellable(s, b.product)) continue;
        const d = servedBy[id] * purchaseProbability(s, SEGMENTS[id], b.product, productPrice(s, shop, b.product)) * b.qty;
        if (d <= 0) continue;
        if (!demand.has(b.product)) demand.set(b.product, new Map());
        demand.get(b.product)!.set(id, d);
      }
    }
    // première passe : chaque produit servi au prorata ; deuxième passe : 40 % des manques reportés sur le même métier
    const want = new Map<ProductId, number>();
    const unmetBySeg = {} as Record<SegmentId, number>;
    const unmetByCraft: Record<Craft, number> = { pain: 0, patisserie: 0 };
    const segUnits = {} as Record<SegmentId, number>;
    for (const [p, bySeg] of demand) {
      const d = [...bySeg.values()].reduce((a, x) => a + x, 0);
      const have = productQty(shop, p);
      const ratio = d > 0 ? Math.min(1, have / d) : 0;
      want.set(p, Math.min(have, d));
      for (const [id, x] of bySeg) {
        segUnits[id] = (segUnits[id] ?? 0) + x * ratio;
        const miss = x * (1 - ratio);
        if (miss > 0) {
          const qty = SEGMENTS[id].basket.find(b => b.product === p)!.qty;
          unmetBySeg[id] = (unmetBySeg[id] ?? 0) + miss / qty;
          unmetByCraft[PRODUCTS[p].craft] += miss;
        }
      }
    }
    for (const craft of ['pain', 'patisserie'] as Craft[]) {
      let sub = unmetByCraft[craft] * 0.4;
      const alt = (Object.keys(shop.stock) as ProductId[]).filter(p => sellable(s, p) && PRODUCTS[p].craft === craft)
        .map(p => [p, productQty(shop!, p) - (want.get(p) ?? 0)] as const).filter(([, r]) => r > 0).sort((a, b) => b[1] - a[1]);
      let recovered = 0;
      for (const [p, rest] of alt) {
        if (sub <= 0) break;
        const t = Math.min(rest, sub);
        want.set(p, (want.get(p) ?? 0) + t);
        sub -= t;
        recovered += t;
      }
      // les clients repêchés ne comptent plus en rupture, au prorata
      if (unmetByCraft[craft] > 0 && recovered > 0) {
        const keep = 1 - recovered / unmetByCraft[craft];
        for (const id of segs) if (unmetBySeg[id]) unmetBySeg[id] *= keep;
      }
    }
    // retrait réel du stock, unités entières, plus vieux d'abord
    let slotRevenue = 0, slotQ = 0, slotUnits = 0;
    for (const [p, w] of want) {
      const n = Math.min(productQty(shop, p), Math.round(w));
      if (n <= 0) continue;
      const taken = takeProduct(shop, p, n, s.day);
      shop = taken.shop;
      sales[p] = (sales[p] ?? 0) + n;
      slotRevenue += n * productPrice(s, shop, p);
      taken.qs.forEach((q, k) => { slotQ += lotQuality(shop!, q, taken.ages[k]); });
      slotUnits += n;
    }
    const qAvg = slotUnits > 0 ? slotQ / slotUnits : 0.3;
    for (const id of segs) {
      const sv = servedBy[id];
      const so = Math.min(sv, unmetBySeg[id] ?? 0);
      const base = 70 + 50 * (qAvg - 0.85) - 20 * (load > 1 ? 1 : 0) - 30 * Math.max(0, priceIdx[id] - 1.2) + 5 * smileShare;
      satSum += sv * clamp(base) - (sv > 0 ? so * 25 : 0) + (segCustomers[id] - sv) * LEAVER_SATISFACTION;
      stockoutCustomers += so;
      bySegment[id] = (bySegment[id] ?? 0) + sv;
    }
    if (i === 1 && noon > 0) slotRevenue += noon * segs.reduce((a, id) => a + servedBy[id], 0);
    revenue += slotRevenue;
    qualitySum += slotQ;
    units += slotUnits;
    customers += total;
    served += segs.reduce((a, id) => a + servedBy[id], 0);
    left += segs.reduce((a, id) => a + segCustomers[id] - servedBy[id], 0);
    if (soldOutAt === null && Object.values(shop.stock).every(lots => (lots ?? []).every(l => l.qty <= 0))) soldOutAt = i;
  }

  const roundedCustomers = Math.round(customers);
  const roundedLeft = Math.min(roundedCustomers, Math.round(left));
  const satisfaction = customers > 0 ? clamp(satSum / customers) : 0;
  revenue = roundCents(revenue);
  if (roundedCustomers >= 10) shop = { ...shop, reputation: shop.reputation + 0.05 * (satisfaction - shop.reputation) };
  if (customers > 0) shop = { ...shop, loyalty: Math.max(0, Math.min(1, shop.loyalty + (satisfaction > 70 ? 0.01 : satisfaction < 50 ? -0.02 : 0))) };
  const fidelity = s.marketing.fidelite ? roundCents(revenue * MARKETING_EFFECT.fideliteShare) : 0;
  const sold = Object.values(sales).reduce((a, n) => a + (n ?? 0), 0);
  const md = s.monthDraft;
  const monthSales = { ...md.sales };
  for (const [p, n] of Object.entries(sales)) monthSales[p as ProductId] = (monthSales[p as ProductId] ?? 0) + (n ?? 0);
  const monthSegs = { ...md.segments };
  for (const [id, n] of Object.entries(bySegment)) monthSegs[id as SegmentId] = (monthSegs[id as SegmentId] ?? 0) + (n ?? 0);
  const state: GameState = {
    ...s,
    cash: roundCents(s.cash + revenue - fidelity),
    shops: s.shops.map(sh => (sh.id === shopId ? shop! : sh)),
    stats: { ...s.stats, sold: s.stats.sold + sold, revenue: roundCents(s.stats.revenue + revenue) },
    monthDraft: { ...md, revenue: roundCents(md.revenue + revenue), other: roundCents(md.other + fidelity), sales: monthSales, segments: monthSegs, qualitySum: md.qualitySum + qualitySum, qualityCount: md.qualityCount + units },
  };
  return {
    state, sales, revenue, customers: roundedCustomers, served: roundedCustomers - roundedLeft, leftQueue: roundedLeft, stockouts: Math.round(stockoutCustomers),
    satisfaction, bySegment, leftBySegment, soldOutAt, share: districtVisitors > 0 ? customers / districtVisitors : 0, rivalCustomers, districtVisitors, qualitySold: units > 0 ? qualitySum / units : 0,
  };
}

function clamp(x: number) { return Math.max(0, Math.min(100, x)); }
