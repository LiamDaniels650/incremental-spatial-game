// §12 — Étapes : boutique, société, laboratoire, gérants.
import { roundCents } from '../core/format';
import type { DistrictId, EquipmentId, GameState, Shop } from '../core/types';
import { DISTRICTS } from '../content/districts';
import { EQUIPMENT } from '../content/equipment';
import { STAGE_RULES } from '../content/finance';

export const shopCost = (district: DistrictId) => DISTRICTS[district].keyMoney + STAGE_RULES.depositMonths * DISTRICTS[district].rent;

export function canOpenShop(s: GameState, district: DistrictId): boolean {
  if (DISTRICTS[district].market || s.shops.some(sh => sh.district === district)) return false;
  if (s.cash < shopCost(district)) return false;
  if (s.stage === 1) return s.stats.marketDays >= STAGE_RULES.shopMarketDays;
  if (s.stage === 3) return s.shops.length < STAGE_RULES.maxShops;
  return false;
}

function withShopOven(equipment: Shop['equipment']): Shop['equipment'] {
  const capacity = (id?: EquipmentId) => (id ? EQUIPMENT[id].ovenCapacity ?? 0 : 0);
  return capacity(equipment.four) >= capacity(STAGE_RULES.shopOven) ? equipment : { ...equipment, four: STAGE_RULES.shopOven };
}

export function openShop(s: GameState, district: DistrictId): GameState {
  if (!canOpenShop(s, district)) return s;
  const d = DISTRICTS[district];
  const deposit = STAGE_RULES.depositMonths * d.rent;
  const stall = s.shops.find(sh => DISTRICTS[sh.district].market);
  const id = `b-${district}`;
  const shop: Shop = {
    id, district, slots: [true, true, true, false], openDays: [false, true, true, true, true, true, false],
    equipment: withShopOven(s.stage === 1 && stall ? { ...stall.equipment } : {}),
    stock: s.stage === 1 && stall ? stall.stock : {}, plan: s.stage === 1 && stall ? { ...stall.plan } : {},
    reputation: s.stage === 1 && stall ? stall.reputation : 50, loyalty: 0, managerId: null, deposit, serviceBoost: 1,
  };
  const first = s.stage === 1;
  return {
    ...s,
    stage: first ? 2 : s.stage,
    cash: roundCents(s.cash - d.keyMoney - deposit),
    shops: first ? [shop] : [...s.shops, shop],
    founder: first ? { ...s.founder, shopId: id } : s.founder,
    staff: first ? s.staff.map(e => ({ ...e, shopId: id })) : s.staff,
    marketing: first ? { ...s.marketing, panneau: [] } : s.marketing,
    flags: first ? { ...s.flags, boutique_jour: s.day } : s.flags,
    monthDraft: { ...s.monthDraft, other: roundCents(s.monthDraft.other + d.keyMoney) },
  };
}

const lastMonthRevenue = (s: GameState) => s.months[s.months.length - 1]?.revenue ?? 0;
const paidStaff = (s: GameState) => s.staff.filter(e => e.salary > 0 && e.leavingDay === null).length;

export function canCreateCompany(s: GameState): boolean {
  const opened = s.flags.boutique_jour;
  return s.stage === 2 && opened !== undefined && s.day - opened >= STAGE_RULES.companyShopDays && lastMonthRevenue(s) >= STAGE_RULES.companyRevenue && paidStaff(s) >= STAGE_RULES.companyEmployees && s.cash >= STAGE_RULES.companyCost;
}

export function createCompany(s: GameState): GameState {
  if (!canCreateCompany(s)) return s;
  return { ...s, stage: 3, cash: roundCents(s.cash - STAGE_RULES.companyCost), monthDraft: { ...s.monthDraft, other: roundCents(s.monthDraft.other + STAGE_RULES.companyCost) } };
}

export const canOpenLab = (s: GameState) => s.stage === 3 && !s.lab && s.cash >= STAGE_RULES.labPrice;

/** Laboratoire central : fourni avec un four à sole et un pétrin. */
export function openLab(s: GameState): GameState {
  if (!canOpenLab(s)) return s;
  return { ...s, cash: roundCents(s.cash - STAGE_RULES.labPrice), lab: { equipment: { four: 'four_sole', petrin: 'petrin' }, plan: {} } };
}

export function assignManager(s: GameState, shopId: string, employeeId: string | null): GameState {
  if (!s.shops.some(sh => sh.id === shopId)) return s;
  if (employeeId === null) return { ...s, shops: s.shops.map(sh => (sh.id === shopId ? { ...sh, managerId: null } : sh)) };
  const e = s.staff.find(x => x.id === employeeId && x.role === 'gerant');
  if (!e) return s;
  return {
    ...s,
    shops: s.shops.map(sh => (sh.id === shopId ? { ...sh, managerId: employeeId } : sh.managerId === employeeId ? { ...sh, managerId: null } : sh)),
    staff: s.staff.map(x => (x.id === employeeId ? { ...x, shopId } : x)),
  };
}
