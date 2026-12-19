// Actions du joueur : pures ; une action impossible renvoie le même objet.
import { roundCents } from '../core/format';
import type { EquipmentId, FounderHours, GameState, IngredientId, ProductId, Shop, Slot, StandingOrder, TrainingId } from '../core/types';
import { EQUIPMENT, RESALE_RATE } from '../content/equipment';
import { PRODUCTS, TRAININGS } from '../content/products';
import { overdraftLimit } from './finance';
import { MAX_HOURS } from './founder';
import { INGREDIENTS, SUPPLIERS } from '../content/ingredients';
import { canOrder, ingredientQty, placeOrder, unitPrice } from './inventory';
import type { SupplierId } from '../core/types';

export function isUnlocked(s: GameState, p: ProductId): boolean {
  const u = PRODUCTS[p].unlock;
  if (u.training) return s.recipes.includes(p);
  return (u.stage ?? 1) <= s.stage;
}

export function setPrice(s: GameState, product: ProductId, price: number): GameState {
  if (!isUnlocked(s, product) || !Number.isFinite(price)) return s;
  const ref = PRODUCTS[product].refPrice;
  const p = roundCents(Math.min(4 * ref, Math.max(0.25 * ref, price)));
  return { ...s, prices: { ...s.prices, [product]: p } };
}

export function setPlan(s: GameState, shopId: string, product: ProductId, qty: number): GameState {
  if (!isUnlocked(s, product) || !Number.isFinite(qty)) return s;
  const n = Math.max(0, Math.floor(qty));
  if (shopId === 'lab') return s.lab ? { ...s, lab: { ...s.lab, plan: { ...s.lab.plan, [product]: n } } } : s;
  if (!s.shops.some(sh => sh.id === shopId)) return s;
  return { ...s, shops: s.shops.map(sh => (sh.id === shopId ? { ...sh, plan: { ...sh.plan, [product]: n } } : sh)) };
}

const editable = (s: GameState, shopId: string) => s.shops.find(sh => sh.id === shopId && sh.district !== 'marche');

export function toggleSlot(s: GameState, shopId: string, slot: Slot): GameState {
  const shop = editable(s, shopId);
  if (!shop) return s;
  const slots = [...shop.slots] as Shop['slots'];
  slots[slot] = !slots[slot];
  return { ...s, shops: s.shops.map(sh => (sh.id === shopId ? { ...sh, slots } : sh)) };
}

export function toggleDay(s: GameState, shopId: string, weekday: number): GameState {
  const shop = editable(s, shopId);
  if (!shop || weekday < 0 || weekday > 6) return s;
  const openDays = shop.openDays.map((o, i) => (i === weekday ? !o : o));
  return { ...s, shops: s.shops.map(sh => (sh.id === shopId ? { ...sh, openDays } : sh)) };
}

/** Heures manuelles : production d'abord, puis vente, puis gestion, 14 h au total. */
export function setFounderHours(s: GameState, hours: FounderHours | 'auto'): GameState {
  if (hours === 'auto') return { ...s, founder: { ...s.founder, hours: 'auto' } };
  let left = MAX_HOURS;
  const take = (x: number) => { const v = Math.max(0, Math.min(left, Number.isFinite(x) ? x : 0)); left -= v; return v; };
  const production = take(hours.production);
  const sales = take(hours.sales);
  const admin = take(hours.admin);
  return { ...s, founder: { ...s.founder, hours: { production, sales, admin } } };
}

export function setFounderShop(s: GameState, shopId: string): GameState {
  if (shopId === 'lab' ? !s.lab : !s.shops.some(sh => sh.id === shopId)) return s;
  return { ...s, founder: { ...s.founder, shopId } };
}

export function trainingPrice(s: GameState, id: TrainingId): number {
  return TRAININGS[id].price * (s.flags.trainingDiscount ? 0.5 : 1);
}

export function canBuyTraining(s: GameState, id: TrainingId): boolean {
  const t = TRAININGS[id];
  return !s.trainings.includes(id) && s.founder.skills.patisserie.level >= t.level && s.cash - trainingPrice(s, id) >= -overdraftLimit(s);
}

export function buyTraining(s: GameState, id: TrainingId): GameState {
  if (!canBuyTraining(s, id)) return s;
  const t = TRAININGS[id];
  const price = trainingPrice(s, id);
  const { trainingDiscount: _d, ...flags } = s.flags;
  return {
    ...s, cash: roundCents(s.cash - price), flags,
    trainings: [...s.trainings, id], recipes: s.recipes.includes(t.product) ? s.recipes : [...s.recipes, t.product],
    prices: { ...s.prices, [t.product]: s.prices[t.product] ?? PRODUCTS[t.product].refPrice },
    monthDraft: { ...s.monthDraft, other: roundCents(s.monthDraft.other + price) },
  };
}

export function canBuyEquipment(s: GameState, where: string, id: EquipmentId): boolean {
  const def = EQUIPMENT[id];
  const target = where === 'lab' ? s.lab : s.shops.find(sh => sh.id === where);
  if (!target || s.stage < def.stage || target.equipment[def.category] === id) return false;
  const old = target.equipment[def.category];
  const refund = old ? EQUIPMENT[old].price * RESALE_RATE : 0;
  return s.cash - def.price + refund >= -overdraftLimit(s);
}

export function buyEquipment(s: GameState, where: string, id: EquipmentId): GameState {
  if (!canBuyEquipment(s, where, id)) return s;
  const def = EQUIPMENT[id];
  const target = where === 'lab' ? s.lab! : s.shops.find(sh => sh.id === where)!;
  const old = target.equipment[def.category];
  const refund = old ? roundCents(EQUIPMENT[old].price * RESALE_RATE) : 0;
  const equipment = { ...target.equipment, [def.category]: id };
  return {
    ...s, cash: roundCents(s.cash - def.price + refund),
    lab: where === 'lab' ? { ...s.lab!, equipment } : s.lab,
    shops: where === 'lab' ? s.shops : s.shops.map(sh => (sh.id === where ? { ...sh, equipment } : sh)),
    flags: { ...s.flags, equipement_achete: (s.flags.equipement_achete ?? 0) + 1 },
  };
}

export function setStandingOrder(s: GameState, rule: StandingOrder): GameState {
  if (!(rule.min >= 0) || !(rule.target > rule.min)) return s;
  return { ...s, standingOrders: [...s.standingOrders.filter(r => r.ingredient !== rule.ingredient), { ...rule }] };
}

export function removeStandingOrder(s: GameState, ingredient: IngredientId): GameState {
  return { ...s, standingOrders: s.standingOrders.filter(r => r.ingredient !== ingredient) };
}

export function setAutoPlan(s: GameState, on: boolean): GameState {
  return { ...s, settings: { ...s.settings, autoPlan: on } };
}

// ——— Achats pour le plan ———

const round3 = (x: number) => Math.round(x * 1000) / 1000;

/** Ingrédients manquants pour tous les plans du jour (stock et livraisons du jour déduits). */
export function missingForPlan(s: GameState): Partial<Record<IngredientId, number>> {
  const need: Partial<Record<IngredientId, number>> = {};
  const plans = s.lab ? [s.lab.plan] : s.shops.map(sh => sh.plan);
  for (const plan of plans) for (const [p, q] of Object.entries(plan) as [ProductId, number][]) {
    for (const [i, r] of Object.entries(PRODUCTS[p].recipe) as [IngredientId, number][]) need[i] = (need[i] ?? 0) + q * r;
  }
  const out: Partial<Record<IngredientId, number>> = {};
  for (const [i, q] of Object.entries(need) as [IngredientId, number][]) {
    // seules les livraisons d'aujourd'hui servent au plan du jour
    const incoming = s.orders.filter(o => o.arrives <= s.day).reduce((a, o) => a + (o.items[i] ?? 0), 0);
    const miss = round3(q - ingredientQty(s, i) - incoming);
    if (miss > 0) out[i] = miss;
  }
  return out;
}

/** Commande ce qui manque chez un fournisseur (complété jusqu'à son minimum) ; impossible → même état. */
export function buyForPlan(s: GameState, supplier: SupplierId): GameState {
  const def = SUPPLIERS[supplier];
  const items = Object.fromEntries(Object.entries(missingForPlan(s)).filter(([i]) => def.ingredients.includes(i as IngredientId))) as Partial<Record<IngredientId, number>>;
  const ids = Object.keys(items) as IngredientId[];
  if (ids.length === 0) return s;
  const cost = ids.reduce((a, i) => a + unitPrice(s, supplier, i) * (items[i] ?? 0), 0);
  if (cost > 0 && cost < def.minimum) {
    const f = def.minimum / cost;
    for (const i of ids) items[i] = Math.ceil((items[i] ?? 0) * f * 1000) / 1000;
  }
  return canOrder(s, supplier, items) ? placeOrder(s, supplier, items) : s;
}

/** Coût des ingrédients d'une unité au prix de base (grossiste). */
export function unitCost(product: ProductId): number {
  return Object.entries(PRODUCTS[product].recipe).reduce((a, [i, q]) => a + (q ?? 0) * INGREDIENTS[i as IngredientId].price, 0);
}
