// §1 — Le fondateur : heures, énergie, burn-out, compétences.
import type { FounderHours, FounderSkill, GameState, ProductId } from '../core/types';
import { ACCOUNTANT, ADMIN } from '../content/finance';
import { PRODUCTS } from '../content/products';
import { XP_PER_LEVEL } from '../content/staff';
import { openSlots, SLOT_HOURS } from './customers';
import { laborMinutes, place, type Worker } from './production';
import { present, workersFor } from './staff';

export const MAX_HOURS = 14;
const ADMIN_POSTPONE = 10;
/** Journée sans fatigue excessive : au-delà, l'aide au comptoir n'est plus proposée d'office. */
const COMFORT_HOURS = 8;
const ZERO: FounderHours = { production: 0, sales: 0, admin: 0 };

const active = (s: GameState, kind: string) => s.effects.filter(e => e.kind === kind && (e.from ?? -Infinity) <= s.day && s.day < e.until);

export function founderAvailable(s: GameState): boolean {
  const b = s.founder.burnoutUntil;
  return !(b !== null && s.day < b) && active(s, 'founderAbsent').length === 0;
}

export function maxHours(s: GameState): number {
  return MAX_HOURS + active(s, 'founderExtraHours').reduce((a, e) => a + e.value, 0);
}

/** Heures de gestion dues aujourd'hui (retard compris, comptable déduit, courses au supermarché). */
export function adminNeeded(s: GameState): number {
  const base = ADMIN.base + ADMIN.perEmployee * s.staff.length - (s.flags.comptable ? ACCOUNTANT.hoursPerWeek / 7 : 0);
  return Math.max(0, base) + s.adminBacklog + (s.flags.supermarketHours ?? 0);
}

/** Répartition proposée : gestion due, puis la fournée (au moins la moitié du reste), puis la vente si aucun vendeur ; total ≤ 14 h. */
export function autoHours(s: GameState): FounderHours {
  if (!founderAvailable(s)) return { ...ZERO };
  const cap = maxHours(s);
  const shop = s.shops.find(sh => sh.id === s.founder.shopId);
  let sales = 0;
  let production = 0;
  let openHours = 0;
  if (shop) {
    const open = openSlots(s, shop);
    const sellers = present(s, shop.id, s.day).filter(e => e.role === 'vendeur' || e.role === 'gerant');
    openHours = open.reduce((a, o, i) => a + (o ? SLOT_HOURS[i] : 0), 0);
    if (sellers.length === 0) sales = openHours;
    if (open.some(Boolean) || s.lab) {
      const level = (p: ProductId) => s.founder.skills[PRODUCTS[p].craft].level;
      const where = place(s, shop.id) ?? shop;
      const need = (Object.entries(shop.plan) as [ProductId, number][]).reduce((a, [p, q]) => a + q * laborMinutes(s, p, level(p), where), 0);
      const have = workersFor(s, shop.id).reduce((a, w) => a + w.minutes * w.speed, 0);
      production = Math.max(0, need - have) / 60;
    }
  }
  // les jours sans boutique ouverte, la gestion attend (jour de repos) sauf si le retard devient lourd
  const workday = !!shop && openSlots(s, shop).some(Boolean);
  const due = adminNeeded(s);
  const admin = Math.min(workday || s.adminBacklog >= ADMIN_POSTPONE ? due : 0, cap);
  // Au-delà du plafond, la fournée garde au moins la moitié des heures restantes : vendre sans rien à vendre ne sert à rien.
  const rest = cap - admin;
  if (production + sales > rest) {
    production = Math.min(production, Math.max(rest - sales, rest / 2));
    sales = Math.min(sales, rest - production);
  }
  // avec des vendeurs, le temps libre va au comptoir, jusqu'à une journée confortable
  if (sales === 0 && openHours > 0) sales = Math.max(0, Math.min(openHours, COMFORT_HOURS - production - admin));
  // la fournée s'arrondit au centième d'heure supérieur pour couvrir tout le plan
  return { production: Math.max(0, Math.ceil(production * 100 - 1e-6) / 100), sales: round2(sales), admin: round2(admin) };
}

export function founderHours(s: GameState): FounderHours {
  if (!founderAvailable(s)) return { ...ZERO };
  if (s.founder.hours === 'auto') return autoHours(s);
  const h = s.founder.hours;
  const cap = maxHours(s);
  const total = h.production + h.sales + h.admin;
  if (total <= cap) return { ...h };
  const f = cap / total;
  return { production: h.production * f, sales: h.sales * f, admin: h.admin * f };
}

export function energySpeed(energy: number): number {
  return energy < 30 ? 0.6 + 0.4 * (energy / 30) : 1;
}

export function founderWorker(s: GameState, hours: FounderHours): Worker | null {
  if (!founderAvailable(s) || hours.production <= 0) return null;
  return { id: 'founder', craft: 'any', level: 0, minutes: hours.production * 60, speed: energySpeed(s.founder.energy) };
}

/** Fin de journée : énergie, jours consécutifs, burn-out, expérience vente/gestion et passages de niveau. */
export function updateFounder(s: GameState, worked: FounderHours): GameState {
  const f = s.founder;
  if (f.burnoutUntil !== null) {
    if (s.day < f.burnoutUntil) return { ...s, founder: { ...f, consecutiveDays: 0 } };
    return { ...s, founder: { ...f, energy: 50, burnoutUntil: null, consecutiveDays: 0 } };
  }
  const total = worked.production + worked.sales + worked.admin;
  const consecutiveDays = total > 0 ? f.consecutiveDays + 1 : 0;
  let delta = total === 0 ? 15 : total <= 6 ? 5 : -4 * (total - 6);
  if (total > 0 && consecutiveDays >= 7) delta -= 3;
  const energy = Math.max(0, Math.min(100, round2(f.energy + delta)));
  const skills = { ...f.skills, vente: { ...f.skills.vente, xp: f.skills.vente.xp + worked.sales }, gestion: { ...f.skills.gestion, xp: f.skills.gestion.xp + worked.admin } };
  for (const k of Object.keys(skills) as FounderSkill[]) skills[k] = levelUp(skills[k], XP_PER_LEVEL.founder);
  const burnt = energy <= 0;
  return {
    ...s,
    founder: { ...f, energy, consecutiveDays, skills, burnoutUntil: burnt ? s.day + 7 : null },
    stats: burnt ? { ...s.stats, burnouts: s.stats.burnouts + 1 } : s.stats,
    monthDraft: { ...s.monthDraft, maxFounderHours: Math.max(s.monthDraft.maxFounderHours, total) },
  };
}

export function levelUp(skill: { level: number; xp: number }, per: number): { level: number; xp: number } {
  let { level, xp } = skill;
  while (level < 5 && xp >= per * level - 1e-9) { xp -= per * level; level += 1; }
  return { level, xp: round2(Math.max(0, xp)) };
}

function round2(x: number) { return Math.round(x * 100) / 100; }
