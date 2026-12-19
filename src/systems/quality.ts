// §4 — Qualité des produits, gamme des ingrédients, durée de vie.
import type { Craft, GameState, IngredientId, ProductId, Shop, Tier } from '../core/types';
import { EQUIPMENT } from '../content/equipment';
import { INGREDIENTS } from '../content/ingredients';
import { PRODUCTS } from '../content/products';
import type { Worker } from './production';

export const TIER_FACTOR: Record<Tier, number> = { standard: 1, bio: 1.15, premium: 1.3 };
export const AGE_FACTOR = 0.7;

type Equip = Shop['equipment'];

/** Facteur de gamme moyen pondéré par le coût des ingrédients que la prochaine unité utiliserait. */
export function tierFactor(s: GameState, product: ProductId): number {
  let weight = 0;
  let sum = 0;
  for (const [id, q] of Object.entries(PRODUCTS[product].recipe) as [IngredientId, number][]) {
    const lot = (s.ingredients[id] ?? []).find(l => l.qty > 0);
    const w = q * INGREDIENTS[id].price;
    weight += w;
    sum += w * TIER_FACTOR[lot?.tier ?? 'standard'];
  }
  return weight > 0 ? sum / weight : 1;
}

export function tierOf(s: GameState, product: ProductId): Tier {
  const f = tierFactor(s, product);
  return f >= 1.22 ? 'premium' : f >= 1.07 ? 'bio' : 'standard';
}

/** Meilleur niveau présent dans le métier ; l'autre métier compte un niveau de moins (sauf Polyvalent) ; Perfectionniste +1. */
export function makerLevel(s: GameState, _shopId: string, craft: Craft, workers: Worker[]): number {
  let best = 0;
  for (const w of workers) {
    if (w.minutes <= 0) continue;
    if (w.id === 'founder') { best = Math.max(best, s.founder.skills[craft].level); continue; }
    const emp = s.staff.find(e => e.id === w.id);
    const traits = emp?.traits ?? [];
    let level = emp ? (emp.role === 'apprenti' ? 1 : emp.level) : w.level;
    if (w.craft !== 'any' && w.craft !== craft && !traits.includes('polyvalent')) level -= 1;
    if (traits.includes('perfectionniste')) level += 1;
    best = Math.max(best, level);
  }
  return Math.max(0, best);
}

function equipQualityFactor(equipment: Equip, product: ProductId): number {
  let f = 1;
  for (const id of Object.values(equipment)) {
    const q = id ? EQUIPMENT[id].qualityFactor : undefined;
    if (q && (!q.craft || q.craft === PRODUCTS[product].craft)) f *= q.factor;
  }
  return f;
}

export function perceived(shop: Pick<Shop, 'equipment'>): number {
  return Object.values(shop.equipment).reduce((a, id) => a * (id ? EQUIPMENT[id].perceived ?? 1 : 1), 1);
}

/** Qualité à la sortie du four : (0,4 + 0,15 × niveau) × gamme × équipement. */
export function baseQuality(s: GameState, shop: Pick<Shop, 'equipment'>, product: ProductId, level: number): number {
  return (0.4 + 0.15 * level) * tierFactor(s, product) * equipQualityFactor(shop.equipment, product);
}

/** Qualité vue par le client : base × 0,7^âge × vitrine. */
export function productQuality(s: GameState, shop: Shop, product: ProductId, level: number, ageDays: number): number {
  return lotQuality(shop, baseQuality(s, shop, product, level), ageDays);
}

export function lotQuality(shop: Pick<Shop, 'equipment'>, base: number, ageDays: number): number {
  return base * AGE_FACTOR ** Math.max(0, ageDays) * perceived(shop);
}

export function displayQuality(q: number): number {
  return Math.round(Math.min(10, Math.max(0, q * 6)) * 10) / 10;
}

/** Durée de vie en jours, avec les bonus de chambre froide et de vitrine réfrigérée. */
export function shelfLife(shop: Pick<Shop, 'equipment'>, product: ProductId): number {
  let days = PRODUCTS[product].shelfLife;
  for (const id of Object.values(shop.equipment)) {
    const b = id ? EQUIPMENT[id].shelfBonus : undefined;
    if (b && (!b.craft || b.craft === PRODUCTS[product].craft)) days += b.days;
  }
  return days;
}
