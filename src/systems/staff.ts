// §9 — Employés : présence, production, vente, candidats, embauche, moral, maladie, départs, salaires.
import { dateOf } from '../core/calendar';
import { roundCents } from '../core/format';
import type { Candidate, Employee, GameState, RoleId, TraitId } from '../core/types';
import { EMPLOYER_CHARGES, FIRST_NAMES, HOURS_PER_DAY, LAST_NAMES, OVERTIME_RATE, ROLES, TRAITS, TRIAL_DAYS, XP_PER_LEVEL } from '../content/staff';
import type { Seller } from './customers';
import type { Worker } from './production';

const MONTH_HOURS = (35 * 52) / 12;
const SLOT_HOURS = [4, 3, 4, 2];
const PRODUCERS: Partial<Record<RoleId, Worker['craft']>> = { boulanger: 'pain', patissier: 'patisserie', apprenti: 'any' };
const SELLERS: RoleId[] = ['vendeur', 'gerant'];

export function present(s: GameState, shopId: string, day: number): Employee[] {
  const wd = dateOf(day).weekday;
  return s.staff.filter(e => e.shopId === shopId && !e.restDays.includes(wd) && !(e.sickUntil !== null && day < e.sickUntil) && !(e.leavingDay !== null && day >= e.leavingDay));
}

export function speedOf(e: Employee): number {
  let v = e.speed;
  if (e.morale < 30) v *= 0.8;
  if (e.traits.includes('matinal')) v *= 1.1;
  if (e.traits.includes('rapide')) v *= 1.15;
  if (e.traits.includes('perfectionniste')) v *= 0.9;
  return v;
}

export function workersFor(s: GameState, shopId: string): Worker[] {
  return present(s, shopId, s.day).filter(e => PRODUCERS[e.role]).map(e => ({
    id: e.id, craft: PRODUCERS[e.role]!, level: e.role === 'apprenti' ? 1 : e.level, minutes: HOURS_PER_DAY * 60, speed: speedOf(e),
  }));
}

/** Vendeurs du jour : chacun couvre 7 h, en commençant par les créneaux les moins couverts ; le fondateur ajoute ses heures de vente. */
export function sellersFor(s: GameState, shopId: string, founderSalesHours = 0, open: boolean[] = [true, true, true, true]): Seller[] {
  const cover = [0, 0, 0, 0];
  const assign = (hours: number): number[] => {
    const h = [0, 0, 0, 0];
    let left = hours;
    while (left > 1e-9) {
      const slot = [0, 1, 2, 3].filter(i => open[i] && h[i] < SLOT_HOURS[i]).sort((a, b) => cover[a] - cover[b] || a - b)[0];
      if (slot === undefined) break;
      const t = Math.min(SLOT_HOURS[slot] - h[slot], left);
      h[slot] += t;
      left -= t;
      cover[slot] += 1;
    }
    return h;
  };
  const out: Seller[] = present(s, shopId, s.day).filter(e => SELLERS.includes(e.role)).map(e => ({ id: e.id, level: e.level, hours: assign(HOURS_PER_DAY), smiling: e.traits.includes('souriant') }));
  if (founderSalesHours > 0) out.push({ id: 'founder', level: s.founder.skills.vente.level, hours: assign(founderSalesHours) });
  return out;
}

function pick<T>(xs: readonly T[], rng: () => number): T { return xs[Math.min(xs.length - 1, Math.floor(rng() * xs.length))]; }

export function generateCandidates(s: GameState, rng: () => number): Candidate[] {
  if (s.stage < 2 || dateOf(s.day).weekday !== 0) return [];
  const roles = (Object.values(ROLES)).filter(r => r.stage <= s.stage).map(r => r.id);
  const traitIds = Object.keys(TRAITS) as TraitId[];
  const out: Candidate[] = [];
  for (let k = 0; k < 4; k++) {
    const role = pick(roles, rng);
    const r = rng();
    const level = role === 'apprenti' ? 1 : r < 0.4 ? 1 : r < 0.75 ? 2 : r < 0.95 ? 3 : 4;
    const nTraits = Math.floor(rng() * 3);
    const traits: TraitId[] = [];
    for (let t = 0; t < nTraits; t++) { const id = pick(traitIds, rng); if (!traits.includes(id)) traits.push(id); }
    out.push({
      id: `c${s.day}-${k}`, firstName: pick(FIRST_NAMES, rng), lastName: pick(LAST_NAMES, rng), role, level,
      speed: Math.round((0.8 + 0.4 * rng()) * 100) / 100, traits, salary: ROLES[role].salaries[level - 1], restDays: [6, 0], expires: s.day + 7,
    });
  }
  return out;
}

export function hire(s: GameState, candidateId: string, shopId: string): GameState {
  const c = s.candidates.find(x => x.id === candidateId);
  if (!c || !s.shops.some(sh => sh.id === shopId)) return s;
  const { expires: _e, ...rest } = c;
  const e: Employee = { ...rest, xp: 0, shopId, hiredDay: s.day, morale: 70, sickUntil: null, leavingDay: null, raiseRequested: false, lastRaiseDay: s.day };
  return { ...s, staff: [...s.staff, e], candidates: s.candidates.filter(x => x.id !== candidateId) };
}

export function severance(s: GameState, e: Employee): number {
  return s.day - e.hiredDay <= TRIAL_DAYS ? 0 : e.salary;
}

export function fire(s: GameState, employeeId: string): GameState {
  const e = s.staff.find(x => x.id === employeeId);
  if (!e) return s;
  const cost = severance(s, e);
  return {
    ...s, cash: roundCents(s.cash - cost),
    monthDraft: { ...s.monthDraft, wages: roundCents(s.monthDraft.wages + cost) },
    staff: s.staff.filter(x => x.id !== employeeId),
    shops: s.shops.map(sh => (sh.managerId === employeeId ? { ...sh, managerId: null } : sh)),
  };
}

export function answerRaise(s: GameState, employeeId: string, accept: boolean): GameState {
  return {
    ...s, staff: s.staff.map(e => {
      if (e.id !== employeeId || !e.raiseRequested) return e;
      const target = Math.max(e.salary, ROLES[e.role].salaries[Math.min(e.level, ROLES[e.role].salaries.length) - 1] ?? e.salary);
      return accept
        ? { ...e, salary: e.traits.includes('ambitieux') && target === e.salary ? roundCents(e.salary * 1.05) : target, morale: Math.min(100, e.morale + 8), raiseRequested: false, lastRaiseDay: s.day }
        : { ...e, morale: floorMorale(e, e.morale - 10), raiseRequested: false, lastRaiseDay: s.day };
    }),
  };
}

export function setRestDays(s: GameState, employeeId: string, days: [number, number]): GameState {
  return { ...s, staff: s.staff.map(e => (e.id === employeeId ? { ...e, restDays: days } : e)) };
}

export function moveEmployee(s: GameState, employeeId: string, shopId: string): GameState {
  return { ...s, staff: s.staff.map(e => (e.id === employeeId ? { ...e, shopId } : e)), shops: s.shops.map(sh => (sh.managerId === employeeId && sh.id !== shopId ? { ...sh, managerId: null } : sh)) };
}

const floorMorale = (e: Employee, m: number) => Math.max(e.traits.includes('loyal') ? 40 : 0, Math.min(100, m));

/** Fin de journée pour chaque employé. `workedHours` : heures effectuées (7 par défaut s'il était présent). */
export function updateStaff(s: GameState, workedHours: Record<string, number>, rng: () => number): GameState {
  const flags = { ...s.flags };
  const staff: Employee[] = [];
  let moraleMin = s.monthDraft.moraleMin;
  for (const e0 of s.staff) {
    if (e0.leavingDay !== null && s.day >= e0.leavingDay) continue;
    let e = { ...e0 };
    const here = present(s, e.shopId, s.day).some(x => x.id === e.id);
    const hours = workedHours[e.id] ?? (here ? HOURS_PER_DAY : 0);
    const overtime = Math.max(0, hours - HOURS_PER_DAY);
    const grumpy = s.staff.filter(x => x.id !== e.id && x.shopId === e.shopId && x.traits.includes('raleur')).length;
    let morale = e.morale;
    if (overtime > 0) morale -= 2 * overtime;
    else if (morale < 80) morale = Math.min(80, morale + 0.5);
    morale -= 0.2 * grumpy;
    e.morale = round2(floorMorale(e, morale));
    // maladie
    const sick = rng();
    if (!e.traits.includes('fiable') && (e.sickUntil === null || s.day >= e.sickUntil)) {
      if (sick < 0.003 * (e.traits.includes('fragile') ? 2 : 1)) e.sickUntil = s.day + 1 + Math.floor(rng() * 5);
    }
    if (e.sickUntil !== null && s.day >= e.sickUntil) e.sickUntil = null;
    // expérience des métiers sans production (la production donne la sienne)
    if (!PRODUCERS[e.role] && hours > 0) {
      const mult = (e.traits.includes('apprenant') ? 2 : 1) * (e.traits.includes('ambitieux') ? 1.5 : 1);
      e.xp += hours * mult;
    }
    // passage de niveau
    if (e.role !== 'apprenti') {
      while (e.level < 5 && e.xp >= XP_PER_LEVEL.employee * e.level - 1e-9) {
        e.xp -= XP_PER_LEVEL.employee * e.level;
        e.level += 1;
        e.raiseRequested = true;
        flags.promotions = (flags.promotions ?? 0) + 1;
      }
      e.xp = round2(e.xp);
    } else if (s.day - e.hiredDay >= 365) {
      const bakers = s.staff.filter(x => x.role === 'boulanger').length;
      const pastry = s.staff.filter(x => x.role === 'patissier').length;
      const role: RoleId = pastry < bakers ? 'patissier' : 'boulanger';
      e = { ...e, role, level: 2, xp: 0, salary: ROLES[role].salaries[1], raiseRequested: false, lastRaiseDay: s.day };
      flags.apprentisFormes = (flags.apprentisFormes ?? 0) + 1;
      flags.promotions = (flags.promotions ?? 0) + 1;
    }
    if (e.traits.includes('ambitieux') && !e.raiseRequested && s.day - e.lastRaiseDay >= 180) e.raiseRequested = true;
    // démission
    const quit = rng();
    if (e.leavingDay === null && e.salary > 0) {
      const p = Math.max(0, (30 - e.morale) / 30) * 0.03 * (e.traits.includes('fiable') ? 0.5 : 1);
      if (quit < p) e.leavingDay = s.day + 14;
    }
    moraleMin = Math.min(moraleMin, e.morale);
    staff.push(e);
  }
  const ids = new Set(staff.map(e => e.id));
  return {
    ...s, staff, flags,
    shops: s.shops.map(sh => (sh.managerId && !ids.has(sh.managerId) ? { ...sh, managerId: null } : sh)),
    monthDraft: { ...s.monthDraft, moraleMin },
  };
}

/** Coût du jour : salaire × 1,45 / 30, plus les heures supplémentaires majorées de 25 %. */
export function dailyWages(s: GameState, workedHours: Record<string, number> = {}): number {
  let total = 0;
  for (const e of s.staff) {
    total += (e.salary * (1 + EMPLOYER_CHARGES)) / 30;
    const over = Math.max(0, (workedHours[e.id] ?? 0) - HOURS_PER_DAY);
    total += over * (e.salary / MONTH_HOURS) * OVERTIME_RATE * (1 + EMPLOYER_CHARGES);
  }
  return total;
}

function round2(x: number) { return Math.round(x * 100) / 100; }
