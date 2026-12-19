// §4 — Fournée du jour : temps de travail, four, ingrédients, facteur commun.
import { roundCents } from '../core/format';
import type { Craft, GameState, IngredientId, ProductId, Shop } from '../core/types';
import { EQUIPMENT } from '../content/equipment';
import { ELECTRICITY_PER_OVEN_PLACE } from '../content/finance';
import { PRODUCTS } from '../content/products';
import { addProduct, consume, ingredientQty } from './inventory';
import { baseQuality, makerLevel } from './quality';

export interface Worker { id: string; craft: Craft | 'any'; level: number; minutes: number; speed: number }
export type Limit = 'ingredients' | 'oven' | 'labor';
type Plan = Partial<Record<ProductId, number>>;
type Place = Pick<Shop, 'equipment'>;

const EPS = 1e-9;

export function place(s: GameState, shopId: string): Place | null {
  if (shopId === 'lab') return s.lab;
  return s.shops.find(sh => sh.id === shopId) ?? null;
}

export function laborMinutes(_s: GameState, product: ProductId, level: number, shop: Place): number {
  const def = PRODUCTS[product];
  let f = def.minutes * (1.3 - 0.1 * level);
  for (const id of Object.values(shop.equipment)) {
    for (const t of (id ? EQUIPMENT[id].timeFactors : undefined) ?? []) {
      if ((t.craft && t.craft === def.craft) || t.products?.includes(product)) f *= t.factor;
    }
  }
  return f;
}

export function ovenCapacity(s: GameState, shopId: string, shop: Place): number {
  const base = shop.equipment.four ? EQUIPMENT[shop.equipment.four].ovenCapacity ?? 0 : 0;
  const f = s.effects.filter(e => e.kind === 'oven' && (e.from ?? -Infinity) <= s.day && s.day < e.until && (!e.shopId || e.shopId === shopId)).reduce((a, e) => a * e.value, 1);
  return Math.max(0, base * f);
}

const XP_MULT = (s: GameState, id: string) => {
  const e = s.staff.find(x => x.id === id);
  if (!e) return 1;
  let m = e.role === 'apprenti' ? 2 : 1;
  if (e.traits.includes('apprenant')) m *= 2;
  if (e.traits.includes('ambitieux')) m *= 1.5;
  return m;
};

export function produce(s: GameState, shopId: string, plan: Plan, workers: Worker[]) {
  const made: Plan = {};
  const quality: Partial<Record<ProductId, number>> = {};
  const limits: Limit[] = [];
  const shop = place(s, shopId);
  const items = (Object.entries(plan) as [ProductId, number][]).filter(([, q]) => q > 0);
  if (!shop || items.length === 0) return { state: s, made, quality, limits, ovenUsed: 0 };

  const levels: Record<Craft, number> = { pain: makerLevel(s, shopId, 'pain', workers), patisserie: makerLevel(s, shopId, 'patisserie', workers) };
  const perUnit = (p: ProductId) => laborMinutes(s, p, levels[PRODUCTS[p].craft], shop);

  const laborNeed = items.reduce((a, [p, q]) => a + q * perUnit(p), 0);
  const laborHave = workers.reduce((a, w) => a + Math.max(0, w.minutes) * Math.max(0, w.speed), 0);
  const ovenNeed = items.reduce((a, [p, q]) => a + q * PRODUCTS[p].oven, 0);
  const ovenHave = ovenCapacity(s, shopId, shop);
  const need: Partial<Record<IngredientId, number>> = {};
  for (const [p, q] of items) for (const [i, r] of Object.entries(PRODUCTS[p].recipe) as [IngredientId, number][]) need[i] = (need[i] ?? 0) + q * r;

  // Un rapport à un millionième de 1 près est un plan couvert : le bruit de la virgule flottante n'est pas une limite.
  const cap = (r: number) => { const x = Math.min(1, Math.max(0, r)); return x > 1 - 1e-6 ? 1 : x; };
  // Four et bras : facteur commun à tout le plan.
  const ratios: [Limit, number][] = [];
  if (ovenNeed > EPS) ratios.push(['oven', ovenHave / ovenNeed]);
  if (laborNeed > EPS) ratios.push(['labor', laborHave / laborNeed]);
  const common = cap(Math.min(1, ...ratios.map(([, r]) => r)));
  if (common < 1) for (const [l, r] of ratios) if (cap(r) <= common + EPS) limits.push(l);
  // Ingrédients : chaque produit n'est réduit que par les ingrédients de sa propre recette.
  const ingRatio: Partial<Record<IngredientId, number>> = {};
  for (const [i, q] of Object.entries(need) as [IngredientId, number][]) ingRatio[i] = q > EPS ? cap(ingredientQty(s, i) / q) : 1;
  const factorOf = (p: ProductId) => Math.min(common, ...Object.keys(PRODUCTS[p].recipe).map(i => ingRatio[i as IngredientId] ?? 1));
  if (Object.values(ingRatio).some(r => (r ?? 1) < 1)) limits.push('ingredients');

  let state = s;
  let ovenUsed = 0;
  const used: Partial<Record<IngredientId, number>> = {};
  const laborByCraft: Record<Craft, number> = { pain: 0, patisserie: 0 };
  let target: Shop | null = shopId === 'lab' ? null : state.shops.find(sh => sh.id === shopId)!;
  for (const [p, q] of items) {
    const n = Math.floor(q * factorOf(p) + EPS);
    if (n <= 0) continue;
    made[p] = n;
    ovenUsed += n * PRODUCTS[p].oven;
    laborByCraft[PRODUCTS[p].craft] += n * perUnit(p);
    for (const [i, r] of Object.entries(PRODUCTS[p].recipe) as [IngredientId, number][]) used[i] = (used[i] ?? 0) + n * r;
    quality[p] = baseQuality(s, shop, p, levels[PRODUCTS[p].craft]);
    if (target) target = addProduct(target, p, n, s.day, quality[p]);
  }
  const clean = Object.fromEntries(Object.entries(used).map(([i, q]) => [i, Math.min(q, ingredientQty(s, i as IngredientId))]));
  state = consume(state, clean);
  if (target) state = { ...state, shops: state.shops.map(sh => (sh.id === shopId ? target! : sh)) };

  const electricity = roundCents(ovenUsed * ELECTRICITY_PER_OVEN_PLACE);
  state = { ...state, cash: roundCents(state.cash - electricity), monthDraft: { ...state.monthDraft, other: roundCents(state.monthDraft.other + electricity) } };
  state = giveXp(state, workers, laborHave, laborByCraft);
  return { state, made, quality, limits, ovenUsed: Math.round(ovenUsed * 100) / 100 };
}

/** Une heure de travail = 1 point d'expérience, réparti au prorata des minutes de chacun. */
function giveXp(s: GameState, workers: Worker[], laborHave: number, byCraft: Record<Craft, number>): GameState {
  const total = byCraft.pain + byCraft.patisserie;
  if (total <= 0 || laborHave <= 0) return s;
  let out = s;
  for (const w of workers) {
    const share = (Math.max(0, w.minutes) * Math.max(0, w.speed)) / laborHave;
    const hours = (share * total) / 60;
    if (hours <= 0) continue;
    if (w.id === 'founder') {
      const skills = { ...out.founder.skills };
      for (const c of ['pain', 'patisserie'] as Craft[]) {
        const h = hours * (byCraft[c] / total);
        if (h > 0) skills[c] = { ...skills[c], xp: skills[c].xp + h };
      }
      out = { ...out, founder: { ...out.founder, skills } };
    } else {
      const m = XP_MULT(out, w.id);
      out = { ...out, staff: out.staff.map(e => (e.id === w.id ? { ...e, xp: e.xp + hours * m } : e)) };
    }
  }
  return out;
}
