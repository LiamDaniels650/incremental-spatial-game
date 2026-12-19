// Petites transformations pures utilisées par les choix d'événements.
import { dateOf } from '../core/calendar';
import { roundCents } from '../core/format';
import type { Employee, GameState, IngredientId, ProductId, Shop, TimedEffect } from '../core/types';
import { FIRST_NAMES, LAST_NAMES } from './staff';

export const mainShop = (s: GameState): Shop => s.shops.find(sh => sh.id === s.founder.shopId) ?? s.shops[0];
export const weekday = (s: GameState) => dateOf(s.day).weekday;
export const lastRevenue = (s: GameState) => s.history[s.history.length - 1]?.revenue ?? 0;

export const addCash = (s: GameState, x: number): GameState => ({ ...s, cash: roundCents(s.cash + x) });

export const addReputation = (s: GameState, x: number): GameState => ({
  ...s, shops: s.shops.map(sh => ({ ...sh, reputation: Math.max(0, Math.min(100, sh.reputation + x)) })),
});

export const addEffect = (s: GameState, e: Omit<TimedEffect, 'until'> & { days: number; from?: number }): GameState => {
  const { days, ...rest } = e;
  const from = e.from ?? s.day;
  return { ...s, effects: [...s.effects, { ...rest, from, until: from + days }] };
};

/** Retire jusqu'à n produits du stock de la boutique principale (les plus vieux d'abord). */
export function giveProducts(s: GameState, n: number): GameState {
  const shop = mainShop(s);
  let left = n;
  const stock = { ...shop.stock };
  for (const id of Object.keys(stock) as ProductId[]) {
    const lots = (stock[id] ?? []).map(l => ({ ...l }));
    for (const lot of lots) {
      const take = Math.min(lot.qty, left);
      lot.qty -= take;
      left -= take;
    }
    stock[id] = lots.filter(l => l.qty > 0);
    if (left <= 0) break;
  }
  return { ...s, shops: s.shops.map(sh => (sh.id === shop.id ? { ...sh, stock } : sh)) };
}

export const moraleAll = (s: GameState, x: number): GameState => ({
  ...s, staff: s.staff.map(e => ({ ...e, morale: Math.max(e.traits.includes('loyal') ? 40 : 0, Math.min(100, e.morale + x)) })),
});

export const salaryAll = (s: GameState, f: number): GameState => ({ ...s, staff: s.staff.map(e => ({ ...e, salary: roundCents(e.salary * f) })) });

export function orderIngredient(s: GameState, ingredient: IngredientId, qty: number, unitPrice: number, days: number): GameState {
  const cost = roundCents(qty * unitPrice);
  return { ...addCash(s, -cost), orders: [...s.orders, { supplier: 'grossiste', items: { [ingredient]: qty }, arrives: s.day + days, cost }] };
}

export function intern(s: GameState, rand: () => number): GameState {
  const e: Employee = {
    id: `stagiaire-${s.day}`, firstName: FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)], lastName: LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)],
    role: 'vendeur', level: 1, xp: 0, speed: 1, traits: [], salary: 0, morale: 80, shopId: mainShop(s).id, restDays: [6, 0],
    hiredDay: s.day, sickUntil: null, leavingDay: s.day + 60, raiseRequested: false, lastRaiseDay: s.day,
  };
  return { ...s, staff: [...s.staff, e] };
}

export const nextWeekday = (s: GameState, target: number) => s.day + ((target - weekday(s) + 7) % 7 || 7);
