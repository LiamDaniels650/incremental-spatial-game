// Bot de simulation : joue la partie avec les mêmes actions que l'interface, pour vérifier le rythme et l'équilibre.
import { roundCents } from '../core/format';
import { newGame } from '../core/state';
import type { DayReport, DistrictId, MonthReport, EquipmentCategory, EquipmentId, GameState, IngredientId, ProductId, RoleId, TrainingId } from '../core/types';
import { DISTRICT_ORDER, DISTRICTS } from '../content/districts';
import { EQUIPMENT } from '../content/equipment';
import { STAGE_RULES } from '../content/finance';
import { PRODUCT_ORDER, PRODUCTS, TRAININGS } from '../content/products';
import { EMPLOYER_CHARGES } from '../content/staff';
import { setFounderHours, buyEquipment, buyForPlan, buyTraining, canBuyEquipment, canBuyTraining, isUnlocked, missingForPlan, setPlan, setPrice, setStandingOrder, trainingPrice } from '../systems/actions';
import { acceptContract } from '../systems/contracts';
import { sellable, openSlots } from '../systems/customers';
import { resolveDay } from '../systems/day';
import { eventChoices, resolveEventSeeded } from '../systems/events';
import { borrow, maxLoan, monthlyCosts, overdraftLimit } from '../systems/finance';
import { acceptOrder } from '../systems/orders';
import { assignManager, canCreateCompany, canOpenShop, createCompany, openShop, shopCost } from '../systems/stages';
import { hire } from '../systems/staff';
import { autoHours, founderHours } from '../systems/founder';

export type BotStyle = 'careful' | 'reckless';
export interface BotResult { milestones: Record<string, number>; final: GameState; bankrupt: boolean; reports: DayReport[]; months: (MonthReport & { stage: number; staff: number; shops: number })[] }

const isMarket = (d: DistrictId) => !!DISTRICTS[d].market;
const DEFAULT_PLAN: Partial<Record<ProductId, number>> = { baguette: 30, campagne: 6, croissant: 15, cookie: 8, pain_choc: 10, tarte: 3, eclair: 6, sandwich: 10, macarons: 6, gateau: 1, galette: 2 };

function monthlyBurn(s: GameState): number {
  const m = monthlyCosts(s);
  return m.rent + m.loans + m.insurance + m.accountant + m.panneau + s.staff.reduce((a, e) => a + e.salary * (1 + EMPLOYER_CHARGES), 0);
}

/** Dernier rapport où cette boutique était ouverte. */
function lastOpen(reports: DayReport[], shopId: string) {
  for (let i = reports.length - 1; i >= 0 && i >= reports.length - 10; i--) {
    const b = reports[i].byShop.find(x => x.shopId === shopId);
    if (b?.open) return b;
  }
  return null;
}

function planShops(s: GameState, reports: DayReport[]): GameState {
  for (const shop of s.shops) {
    const last = lastOpen(reports, shop.id);
    for (const p of PRODUCT_ORDER) {
      if (!isUnlocked(s, p) || PRODUCTS[p].contractOnly) continue;
      if (!sellable(s, p)) { s = setPlan(s, shop.id, p, 0); continue; }
      const made = last?.made[p] ?? 0;
      const sold = last?.sales[p] ?? 0;
      const current = shop.plan[p] ?? 0;
      let next: number;
      if (!last || (made === 0 && current === 0)) next = DEFAULT_PLAN[p] ?? 5;
      else if (made === 0) next = current;
      else {
        next = sold * 1.1;
        // tout vendu : la demande est au moins le plan d'hier, même si la production a manqué
        if (sold >= made) next = Math.min(Math.max(current, sold * ((last.stockouts ?? 0) > 0 ? 1.2 : 1.05)), made * 1.5);
        else if (last.thrown > 0) next *= 0.9;
      }
      // les contrats et les commandes du jour sont pris sur le stock de la boutique principale avant les clients
      const extra = shop.id === s.founder.shopId
        ? s.contracts.filter(c => c.product === p).reduce((a, c) => a + c.perDay, 0) + s.customerOrders.filter(o => o.product === p && o.due === s.day).reduce((a, o) => a + o.qty, 0)
        : 0;
      s = setPlan(s, shop.id, p, Math.max(3, Math.round(next)) + extra);
    }
  }
  return s;
}

function dailyNeed(s: GameState): Partial<Record<IngredientId, number>> {
  const need: Partial<Record<IngredientId, number>> = {};
  const plans = s.lab ? [s.lab.plan] : s.shops.map(sh => sh.plan);
  for (const plan of plans) for (const [p, q] of Object.entries(plan) as [ProductId, number][]) {
    for (const [i, r] of Object.entries(PRODUCTS[p].recipe) as [IngredientId, number][]) need[i] = (need[i] ?? 0) + (q ?? 0) * r;
  }
  return need;
}

function stockUp(s: GameState): GameState {
  // commandes automatiques au grossiste : seuil 2 jours, objectif 5 jours ; le marché ouvre 2 jours sur 7 à l'étape 1
  const openShare = s.stage === 1 ? 2 / 7 : 1;
  for (const [i, q] of Object.entries(dailyNeed(s)) as [IngredientId, number][]) {
    const per = q * openShare;
    if (per <= 0) continue;
    s = setStandingOrder(s, { ingredient: i, supplier: 'grossiste', min: Math.ceil(per * 2 * 100) / 100, target: Math.ceil(per * 5 * 100) / 100 + 0.01 });
  }
  // le jour même, ce qui manque se prend au supermarché si l'on vend aujourd'hui
  const opensToday = s.shops.some(sh => openSlots(s, sh).some(Boolean));
  if (opensToday && Object.keys(missingForPlan(s)).length) s = buyForPlan(s, 'supermarche');
  return s;
}

function chooseEvent(s: GameState): GameState {
  const n = eventChoices(s).length;
  for (let i = 0; i < n; i++) {
    const out = resolveEventSeeded(s, i);
    if (out.cash >= -overdraftLimit(out)) return out;
  }
  return resolveEventSeeded(s, n - 1);
}

const NEXT: Partial<Record<string, EquipmentId[]>> = {
  oven: ['four_ventile', 'four_sole', 'four_rotatif'],
  labor: ['petrin', 'laminoir', 'petrin_batteur'],
};

function bestDistrict(s: GameState): DistrictId | null {
  const options = DISTRICT_ORDER.filter(d => !isMarket(d) && canOpenShop(s, d));
  // les étudiants comptent pour moitié (campus vide l'été, petits paniers)
  const score = (d: DistrictId) => Object.entries(DISTRICTS[d].visitors).reduce((a, [seg, x]) => a + (x ?? 0) * (seg === 'etudiants' ? 0.5 : 1), 0) / (DISTRICTS[d].rent + DISTRICTS[d].keyMoney / 36);
  return options.sort((a, b) => score(b) - score(a))[0] ?? null;
}

function cheapestDistrict(s: GameState): DistrictId | null {
  const options = DISTRICT_ORDER.filter(d => !isMarket(d) && !s.shops.some(sh => sh.district === d));
  return options.sort((a, b) => shopCost(a) - shopCost(b))[0] ?? null;
}

const FALLBACK: Partial<Record<RoleId, RoleId[]>> = { boulanger: ['patissier', 'apprenti'], patissier: ['boulanger', 'apprenti'] };

/** Embauche le candidat du rôle demandé le plus proche du niveau 2 ; à défaut, un rôle voisin. */
function hireRole(s: GameState, role: RoleId, shopId: string): GameState {
  for (const r of [role, ...(FALLBACK[role] ?? [])]) {
    const c = s.candidates.filter(x => x.role === r).sort((a, b) => Math.abs(a.level - 2) - Math.abs(b.level - 2))[0];
    if (c) return hire(s, c.id, shopId);
  }
  return s;
}

export function runBot(days: number, style: BotStyle, seed = 1): BotResult {
  let s = newGame(seed);
  const reports: DayReport[] = [];
  const milestones: Record<string, number> = {};
  const streak: Record<string, number> = {};
  const memo: Record<string, number> = {};
  const careful = style === 'careful';
  const months: BotResult['months'] = [];
  let seenMonths = 0;

  s = borrow(s, 'pret_honneur', maxLoan(s, 'pret_honneur'));

  for (let d = 0; d < days; d++) {
    // décisions du matin
    while (s.event) s = chooseEvent(s);
    for (const o of s.orderOffers) if (isUnlocked(s, o.product)) s = acceptOrder(s, o.id);
    if (s.stage >= 3 && s.contracts.length === 0) for (const c of s.contractOffers.filter(o => isUnlocked(s, o.product)).slice(0, 1)) s = acceptContract(s, c.id);

    if (careful) {
      // prix de référence, +5 % quand la boutique principale est vide avant midi 3 jours de suite (plafond +25 %)
      const mainId = s.founder.shopId;
      const early = reports.filter(r => r.byShop.find(x => x.shopId === mainId)?.open).slice(-3).filter(r => { const b = r.byShop.find(x => x.shopId === mainId)!; return b.soldOutAt !== null && b.stockouts > 0.1 * b.customers; }).length;
      for (const p of PRODUCT_ORDER) {
        if (!isUnlocked(s, p)) continue;
        const ref = PRODUCTS[p].refPrice;
        const now = s.prices[p] ?? ref;
        if (early === 3 && reports.length - (memo.lastPrice ?? -99) >= 3) s = setPrice(s, p, roundCents(Math.min(ref * 1.25, now * 1.05)));
        else if (now < ref) s = setPrice(s, p, ref);
      }
      if (early === 3) memo.lastPrice = reports.length;
    } else for (const p of PRODUCT_ORDER) if (isUnlocked(s, p)) s = setPrice(s, p, roundCents(PRODUCTS[p].refPrice * 0.5));
    s = planShops(s, reports);

    const burn = monthlyBurn(s);
    if (careful) {
      for (const id of Object.keys(TRAININGS) as TrainingId[]) if (canBuyTraining(s, id) && s.cash - trainingPrice(s, id) > 2 * burn + 1000) s = buyTraining(s, id);
    }

    // grandir
    if (s.stage === 1 && s.stats.marketDays >= STAGE_RULES.shopMarketDays) {
      const target = careful ? bestDistrict({ ...s, cash: Infinity }) : cheapestDistrict(s);
      if (target) {
        const gap = shopCost(target) + (careful ? 18000 : 0) - s.cash;
        // la prudente n'emprunte que si le prêt couvre l'écart ; l'imprudente prend tout ce qu'on lui prête
        if (!careful) s = borrow(s, 'pret_creation', maxLoan(s, 'pret_creation'));
        else if (gap > 0 && maxLoan(s, 'pret_creation') >= gap) s = borrow(s, 'pret_creation', Math.ceil(gap));
        if (canOpenShop(s, target)) { s = openShop(s, target); milestones.stage2 ??= s.day; }
      }
    }
    if (s.stage === 2 && canCreateCompany(s) && (!careful || s.cash > 6000)) { s = createCompany(s); milestones.stage3 ??= s.day; }
    if (s.stage === 3 && careful) {
      const d = bestDistrict(s);
      if (d && s.cash - shopCost(d) > 2 * burn + 10000) s = openShop(s, d);
    }

    // équipe
    const main = s.shops.find(sh => sh.id === s.founder.shopId) ?? s.shops[0];
    if (s.stage >= 2) {
      if (careful) {
        const last = reports[reports.length - 1]?.byShop.find(b => b.shopId === main.id);
        const lostQueue = !!last && last.customers > 0 && last.leftQueue / last.customers > 0.05;
        const revenue30 = reports.slice(-30).reduce((a, r) => a + r.revenue, 0) * (30 / Math.max(1, Math.min(30, reports.length)));
        const payroll = s.staff.reduce((a, e) => a + e.salary * (1 + EMPLOYER_CHARGES), 0);
        // masse salariale après embauche sous 45 % du chiffre d'affaires des 30 derniers jours (ou premier salarié)
        const afford = (salary: number) => s.cash > 0.5 * burn + salary * (1 + EMPLOYER_CHARGES) + 2000
          && (s.staff.length < 3 || payroll + salary * (1 + EMPLOYER_CHARGES) < 0.45 * revenue30);
        const sellers = s.staff.filter(e => (e.role === 'vendeur' || e.role === 'gerant') && e.shopId === main.id).length;
        const h = founderHours(s);
        const overworked = h.production + h.sales + h.admin > 9;
        const weekly = (memo.lastHire ?? -99) <= s.day - 7;
        if (weekly && overworked && afford(1900)) {
          const minutes = (craft: string) => Object.entries(main.plan).filter(([p]) => PRODUCTS[p as ProductId].craft === craft).reduce((a, [p, q]) => a + (q ?? 0) * PRODUCTS[p as ProductId].minutes, 0);
          const role: RoleId = sellers === 0 && h.sales > h.production ? 'vendeur' : minutes('patisserie') > minutes('pain') ? 'patissier' : 'boulanger';
          const before = s.staff.length;
          s = hireRole(s, role, main.id);
          if (s.staff.length > before) memo.lastHire = s.day;
        } else if (weekly && sellers < 2 && (lostQueue || (sellers === 0 && s.staff.length > 0)) && afford(1800)) {
          const before = s.staff.length;
          s = hireRole(s, 'vendeur', main.id);
          if (s.staff.length > before) memo.lastHire = s.day;
        }
        for (const sh of s.shops) {
          if (sh.id === s.founder.shopId || isMarket(sh.district)) continue;
          if (!sh.managerId) {
            const g = s.staff.find(e => e.role === 'gerant' && e.shopId === sh.id) ?? null;
            if (g) s = assignManager(s, sh.id, g.id);
            else if (afford(3300)) s = hireRole(s, 'gerant', sh.id);
            if (!s.staff.some(e => e.shopId === sh.id && e.role === 'vendeur') && afford(1800)) s = hireRole(s, 'vendeur', sh.id);
            if (!s.staff.some(e => e.shopId === sh.id && (e.role === 'boulanger' || e.role === 'patissier')) && afford(1900)) s = hireRole(s, 'boulanger', sh.id);
          }
        }
      } else if (s.staff.length < 6) {
        for (const c of [...s.candidates]) if (s.staff.length < 6) s = hire(s, c.id, main.id);
      }
    }

    // équipement
    for (const sh of s.shops) {
      if (careful) {
        for (const lim of ['oven', 'labor']) {
          if ((streak[`${sh.id}:${lim}`] ?? 0) < 3) continue;
          const next = (NEXT[lim] ?? []).find(id => sh.equipment[EQUIPMENT[id].category as EquipmentCategory] !== id && canBuyEquipment(s, sh.id, id) && s.cash - EQUIPMENT[id].price > burn);
          if (next && (lim !== 'oven' || (EQUIPMENT[next].ovenCapacity ?? 0) > (EQUIPMENT[sh.equipment.four ?? 'four_domestique'].ovenCapacity ?? 0))) { s = buyEquipment(s, sh.id, next); streak[`${sh.id}:${lim}`] = 0; }
        }
      } else {
        for (const id of Object.keys(EQUIPMENT) as EquipmentId[]) if (canBuyEquipment(s, sh.id, id) && EQUIPMENT[id].price >= (EQUIPMENT[sh.equipment[EQUIPMENT[id].category] ?? 'four_domestique']?.price ?? 0)) s = buyEquipment(s, sh.id, id);
      }
    }

    s = stockUp(s);

    // énergie : la prudente lève le pied (6 h, gestion d'abord) sous 35 d'énergie, jusqu'à remonter à 70
    if (careful) {
      if (s.founder.energy < 35) memo.resting = 1;
      else if (s.founder.energy >= 70) memo.resting = 0;
      if (memo.resting) {
        const a = autoHours(s);
        const admin = Math.min(a.admin, 6);
        const production = Math.min(a.production, 6 - admin);
        s = setFounderHours(s, { production, sales: Math.min(a.sales, 6 - admin - production), admin });
      } else s = setFounderHours(s, 'auto');
    }

    // la journée
    while (s.event) s = chooseEvent(s);
    const r = resolveDay(s);
    s = r.state;
    reports.push(r.report);
    if (reports.length > 60) reports.shift();
    if (r.report.result > 0 && milestones.firstProfit === undefined) milestones.firstProfit = r.report.day;
    for (const b of r.report.byShop) for (const lim of ['oven', 'labor']) streak[`${b.shopId}:${lim}`] = b.limits.includes(lim) ? (streak[`${b.shopId}:${lim}`] ?? 0) + 1 : 0;
    if (s.months.length > seenMonths) months.push({ ...s.months[s.months.length - 1], stage: s.stage, staff: s.staff.length, shops: s.shops.length });
    seenMonths = s.months.length;
    if (s.safeguards > 0) milestones.safeguard ??= s.day;
    if (s.liquidations > 0) milestones.liquidation ??= s.day;
    if (s.stage >= 2) milestones.stage2 ??= s.day;
    if (s.stage >= 3) milestones.stage3 ??= s.day;
  }
  return { milestones, final: s, bankrupt: s.safeguards > 0 || s.liquidations > 0, reports, months };
}
