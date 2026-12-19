// §3 — Ingrédients, fournisseurs, commandes, péremption ; stock de produits finis.
import { roundCents } from '../core/format';
import type { GameState, IngredientId, Lot, ProductId, Shop, SupplierId } from '../core/types';
import { INGREDIENTS, SUPPLIERS } from '../content/ingredients';
import { OVERDRAFT } from '../content/finance';

type Items = Partial<Record<IngredientId, number>>;
const EPS = 1e-9;

const activeEffects = (s: GameState, kind: string) => s.effects.filter(e => e.kind === kind && (e.from ?? -Infinity) <= s.day && s.day < e.until);

export function ingredientQty(s: GameState, id: IngredientId): number {
  return (s.ingredients[id] ?? []).reduce((a, l) => a + l.qty, 0);
}

export function unitPrice(s: GameState, supplier: SupplierId, ingredient: IngredientId): number {
  const def = SUPPLIERS[supplier];
  const base = def.prices?.[ingredient] ?? INGREDIENTS[ingredient].price * def.priceFactor;
  const factor = activeEffects(s, 'ingredientPrice').filter(e => e.ingredient === ingredient).reduce((a, e) => a * e.value, 1);
  return Math.round(base * factor * 10000) / 10000;
}

export function orderCost(s: GameState, supplier: SupplierId, items: Items): number {
  return roundCents(Object.entries(items).reduce((a, [id, q]) => a + unitPrice(s, supplier, id as IngredientId) * (q ?? 0), 0));
}

export function canOrder(s: GameState, supplier: SupplierId, items: Items): boolean {
  const def = SUPPLIERS[supplier];
  const entries = Object.entries(items).filter(([, q]) => (q ?? 0) > 0);
  if (s.stage < def.stage || entries.length === 0) return false;
  if (!entries.every(([id]) => def.ingredients.includes(id as IngredientId))) return false;
  const cost = orderCost(s, supplier, items);
  return cost >= def.minimum && s.cash - cost >= -OVERDRAFT[s.stage];
}

export function placeOrder(s: GameState, supplier: SupplierId, items: Items): GameState {
  const def = SUPPLIERS[supplier];
  const cost = orderCost(s, supplier, items);
  const flags = { ...s.flags };
  if (def.costsFounderHour) flags.supermarketHours = (flags.supermarketHours ?? 0) + 1;
  if (supplier === 'grossiste') flags.commande_grossiste = (flags.commande_grossiste ?? 0) + 1;
  return {
    ...s, cash: roundCents(s.cash - cost), flags,
    orders: [...s.orders, { supplier, items: { ...items }, arrives: s.day + def.leadDays, cost }],
    monthDraft: { ...s.monthDraft, ingredients: roundCents(s.monthDraft.ingredients + cost) },
  };
}

const hasColdRoom = (s: GameState) => s.shops.some(sh => sh.equipment.froid === 'chambre_froide') || s.lab?.equipment.froid === 'chambre_froide';

export function receiveDeliveries(s: GameState): GameState {
  const due = s.orders.filter(o => o.arrives <= s.day);
  if (due.length === 0) return s;
  const ingredients = { ...s.ingredients };
  const life = hasColdRoom(s) ? 14 : 7;
  for (const o of due) {
    for (const [id, q] of Object.entries(o.items) as [IngredientId, number][]) {
      if (!(q > 0)) continue;
      const lot: Lot = { qty: q, expires: INGREDIENTS[id].perishable ? s.day + life : null, tier: SUPPLIERS[o.supplier].tier };
      ingredients[id] = [...(ingredients[id] ?? []), lot];
    }
  }
  return { ...s, ingredients, orders: s.orders.filter(o => o.arrives > s.day) };
}

/** Retire les quantités, lots les plus anciens d'abord. Lève une erreur si le stock manque. */
export function consume(s: GameState, needs: Items): GameState {
  const ingredients = { ...s.ingredients };
  for (const [id, need] of Object.entries(needs) as [IngredientId, number][]) {
    if (!(need > 0)) continue;
    if (ingredientQty(s, id) + EPS < need) throw new Error(`Stock insuffisant : ${id}`);
    let left = need;
    const lots: Lot[] = [];
    for (const lot of ingredients[id] ?? []) {
      const take = Math.min(lot.qty, left);
      left -= take;
      const rest = lot.qty - take;
      if (rest > EPS) lots.push({ ...lot, qty: Math.round(rest * 1e6) / 1e6 });
    }
    ingredients[id] = lots;
  }
  return { ...s, ingredients };
}

export function expireIngredients(s: GameState): { state: GameState; thrown: Items } {
  const thrown: Items = {};
  const ingredients = { ...s.ingredients };
  for (const id of Object.keys(ingredients) as IngredientId[]) {
    const lots = ingredients[id] ?? [];
    const gone = lots.filter(l => l.expires !== null && l.expires <= s.day).reduce((a, l) => a + l.qty, 0);
    if (gone > 0) {
      thrown[id] = gone;
      ingredients[id] = lots.filter(l => !(l.expires !== null && l.expires <= s.day));
    }
  }
  return { state: { ...s, ingredients }, thrown };
}

/** Commandes permanentes : sous le minimum, commande jusqu'à la cible (en comptant ce qui est déjà en route). */
export function runStandingOrders(s: GameState): GameState {
  let out = s;
  for (const rule of s.standingOrders) {
    const incoming = out.orders.reduce((a, o) => a + (o.items[rule.ingredient] ?? 0), 0);
    const have = ingredientQty(out, rule.ingredient) + incoming;
    if (have >= rule.min) continue;
    const def = SUPPLIERS[rule.supplier];
    const price = unitPrice(out, rule.supplier, rule.ingredient);
    const qty = Math.max(Math.ceil(rule.target - have), price > 0 ? Math.ceil(def.minimum / price) : 0);
    const items = { [rule.ingredient]: qty };
    if (canOrder(out, rule.supplier, items)) out = placeOrder(out, rule.supplier, items);
  }
  return out;
}

// ——— Produits finis ———

export function addProduct(shop: Shop, product: ProductId, qty: number, day: number, q = 0.7): Shop {
  if (qty <= 0) return shop;
  return { ...shop, stock: { ...shop.stock, [product]: [...(shop.stock[product] ?? []), { qty, made: day, q }] } };
}

export function productQty(shop: Shop, product: ProductId): number {
  return (shop.stock[product] ?? []).reduce((a, l) => a + l.qty, 0);
}

/** Prend jusqu'à `qty` produits, plus vieux d'abord ; `ages` donne l'âge en jours de chaque unité prise. */
export function takeProduct(shop: Shop, product: ProductId, qty: number, day: number): { shop: Shop; ages: number[]; qs: number[] } {
  const ages: number[] = [];
  const qs: number[] = [];
  let left = Math.max(0, Math.floor(qty));
  const lots = [...(shop.stock[product] ?? [])].sort((a, b) => a.made - b.made).map(l => {
    const take = Math.min(l.qty, left);
    left -= take;
    for (let i = 0; i < take; i++) { ages.push(day - l.made); qs.push(l.q); }
    return { ...l, qty: l.qty - take };
  }).filter(l => l.qty > 0);
  return { shop: { ...shop, stock: { ...shop.stock, [product]: lots } }, ages, qs };
}

/** Fin de journée : jette les lots dont la durée de vie est écoulée (fabriqué le jour d, durée n : vendu jusqu'au jour d + n − 1). */
export function ageProducts(shop: Shop, day: number, shelf: (p: ProductId) => number): { shop: Shop; thrown: number; byProduct: Partial<Record<ProductId, number>> } {
  let thrown = 0;
  const byProduct: Partial<Record<ProductId, number>> = {};
  const stock: Shop['stock'] = {};
  for (const [id, lots] of Object.entries(shop.stock) as [ProductId, NonNullable<Shop['stock'][ProductId]>][]) {
    const keep = lots.filter(l => day - l.made + 1 < shelf(id));
    const gone = lots.reduce((a, l) => a + l.qty, 0) - keep.reduce((a, l) => a + l.qty, 0);
    if (gone > 0) { thrown += gone; byProduct[id] = gone; }
    stock[id] = keep;
  }
  return { shop: { ...shop, stock }, thrown, byProduct };
}
