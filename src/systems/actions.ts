// Actions du joueur : pures ; une action impossible renvoie le même objet.
import { roundCents } from '../core/format';
import type { EquipmentId, FounderHours, GameState, IngredientId, ProductId, Shop, Slot, StandingOrder, TrainingId } from '../core/types';
import { EQUIPMENT, RESALE_RATE } from '../content/equipment';
import { PRODUCTS, TRAININGS } from '../content/products';
import { overdraftLimit } from './finance';
import { MAX_HOURS } from './founder';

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
