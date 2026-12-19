// Le tour : une journée résolue dans un ordre fixe, déterministe (graine stockée dans l'état).
import { dateOf, isFirstOfMonth, isFirstOfYear } from '../core/calendar';
import { formatMoney, roundCents } from '../core/format';
import { nextRandom } from '../core/rng';
import { emptyMonth } from '../core/state';
import type { Alert, DayReport, FounderHours, GameState, ProductId, Shop, ShopReport } from '../core/types';
import { DISTRICTS, RIVALS } from '../content/districts';
import { ADMIN } from '../content/finance';
import { PRODUCTS } from '../content/products';
import { applyCosts, checkSolvency, overdraftLimit, yearlyTax } from './finance';
import { founderAvailable, founderHours, founderWorker, adminNeeded, updateFounder } from './founder';
import { ageProducts, addProduct, expireIngredients, ingredientQty, receiveDeliveries, runStandingOrders } from './inventory';
import { openSlots, sellDay } from './customers';
import { deliverContracts, monthlyOffers } from './contracts';
import { fulfilOrders, rollCustomerOrder } from './orders';
import { produce, type Worker } from './production';
import { displayQuality, shelfLife } from './quality';
import { accumulateRivals, monthlyRivals } from './rivals';
import { generateCandidates, sellersFor, updateStaff, workersFor } from './staff';
import { rollEvent } from './events';
import { newChallenge, settleChallenge, updateChallenge } from './challenges';
import { checkProgress } from './progress';

const HISTORY = 60;

function makeRng(seed: number) {
  let current = seed;
  const rng = () => { const [v, n] = nextRandom(current); current = n; return v; };
  return { rng, seed: () => current };
}

function drawWeather(day: number, rng: () => number): string {
  const m = dateOf(day).month;
  const r = rng();
  if ((m === 7 || m === 8) && r < 0.15) return 'canicule';
  if ((m === 12 || m <= 2) && r < 0.25) return 'froid';
  return rng() < 0.3 ? 'pluie' : 'beau';
}

const mainShopId = (s: GameState) => (s.shops.some(sh => sh.id === s.founder.shopId) ? s.founder.shopId : s.shops[0]?.id);

/** Clôture du mois écoulé, frais du nouveau mois, concurrents, contrats, défi. */
function startOfMonth(s: GameState, rng: () => number): GameState {
  const md = s.monthDraft;
  const result = roundCents(md.revenue - md.ingredients - md.wages - md.rent - md.other);
  const closed = { ...md, result, cashEnd: s.cash, minCash: Number.isFinite(md.minCash) ? md.minCash : s.cash };
  let out: GameState = { ...s, months: [...s.months, closed].slice(-120), monthDraft: emptyMonth(s.day), yearResult: roundCents(s.yearResult + result) };
  if (isFirstOfYear(s.day)) out = yearlyTax(out);
  out = applyCosts(out, 'month');
  out = monthlyRivals(out, rng);
  out = monthlyOffers(out, rng);
  out = settleChallenge(out);
  out = newChallenge(out, rng);
  return out;
}

/** Plan d'un gérant : plan suggéré avec une erreur de ±(30 % − 5 % × niveau). */
function managerPlan(s: GameState, shop: Shop, rng: () => number): Shop['plan'] {
  const m = s.staff.find(e => e.id === shop.managerId);
  if (!m) return shop.plan;
  const err = Math.max(0, 0.3 - 0.05 * m.level);
  const base = suggestedPlan(s, shop.id);
  return Object.fromEntries(Object.entries(base).map(([p, q]) => [p, Math.max(0, Math.round((q ?? 0) * (1 + err * (2 * rng() - 1))))]));
}

export function suggestedPlan(s: GameState, shopId: string): Partial<Record<ProductId, number>> {
  const shop = s.shops.find(sh => sh.id === shopId);
  if (!shop) return {};
  if (shop.equipment.logiciel !== 'logiciel' && !shop.managerId) return { ...shop.plan };
  const same = s.history.filter(r => r.day < s.day && s.day - r.day <= 14 && (s.day - r.day) % 7 === 0);
  if (same.length === 0) return { ...shop.plan };
  const totals: Partial<Record<ProductId, number>> = {};
  for (const r of same) for (const [p, n] of Object.entries(r.byShop.find(b => b.shopId === shopId)?.sales ?? {})) totals[p as ProductId] = (totals[p as ProductId] ?? 0) + (n ?? 0);
  return Object.fromEntries(Object.entries(totals).map(([p, n]) => [p, Math.round(((n ?? 0) / same.length) * 1.1)]));
}

function refused(s: GameState, text: string): { state: GameState; report: DayReport } {
  return { state: s, report: { day: s.day, weather: s.weather, byShop: [], revenue: 0, costs: 0, result: 0, cash: s.cash, founderEnergy: s.founder.energy, alerts: [{ kind: 'event', text, blocking: true }], reasons: [] } };
}

export function resolveDay(s0: GameState): { state: GameState; report: DayReport } {
  if (s0.event) return refused(s0, 'Une décision vous attend avant de commencer la journée.');
  const { rng, seed } = makeRng(s0.rng);
  const cashStart = s0.cash;
  const startLiquidations = s0.liquidations;
  let s: GameState = { ...s0, weather: drawWeather(s0.day, rng) };
  if (isFirstOfMonth(s.day) && s.day > 0) s = startOfMonth(s, rng);

  // matin : livraisons, péremption, commandes permanentes, candidats
  s = receiveDeliveries(s);
  const expired = expireIngredients(s);
  s = runStandingOrders(expired.state);
  if (dateOf(s.day).weekday === 0) s = { ...s, candidates: [...s.candidates.filter(c => c.expires > s.day), ...generateCandidates(s, rng)] };
  else s = { ...s, candidates: s.candidates.filter(c => c.expires > s.day) };

  const hours: FounderHours = founderHours(s);
  const fWorker = founderWorker(s, hours);
  const reports = new Map<string, ShopReport>();
  const blank = (shop: Shop): ShopReport => ({ shopId: shop.id, customers: 0, served: 0, leftQueue: 0, stockouts: 0, sales: {}, revenue: 0, made: {}, thrown: 0, limits: [], satisfaction: 0, share: 0, soldOutAt: null, bySegment: {}, qualitySold: 0, open: false });
  for (const shop of s.shops) reports.set(shop.id, blank(shop));

  // production : laboratoire d'abord (étape 3), puis chaque boutique ouverte
  if (s.lab) {
    const workers: Worker[] = [...workersFor(s, 'lab'), ...(fWorker && s.founder.shopId === 'lab' ? [fWorker] : [])];
    const r = produce(s, 'lab', s.lab.plan, workers);
    s = r.state;
    const drivers = s.staff.filter(e => e.role === 'livreur' && e.shopId === 'lab' && (e.sickUntil === null || s.day >= e.sickUntil) && !e.restDays.includes(dateOf(s.day).weekday)).length;
    const served = s.shops.slice(0, drivers * 2);
    const demand = (sh: Shop, p: ProductId) => Math.max(0, sh.plan[p] ?? 0);
    let shops = s.shops;
    for (const [p, n] of Object.entries(r.made) as [ProductId, number][]) {
      const total = served.reduce((a, sh) => a + demand(sh, p), 0);
      let left = n;
      served.forEach((sh, i) => {
        const share = i === served.length - 1 ? left : total > 0 ? Math.floor((n * demand(sh, p)) / total) : Math.floor(n / served.length);
        left -= share;
        if (share > 0) shops = shops.map(x => (x.id === sh.id ? addProduct(x, p, share, s.day, r.quality[p]) : x));
        const rep = reports.get(sh.id)!;
        rep.made[p] = (rep.made[p] ?? 0) + share;
      });
    }
    s = { ...s, shops, monthDraft: { ...s.monthDraft, produced: s.monthDraft.produced + Object.values(r.made).reduce((a, x) => a + (x ?? 0), 0) } };
    if (r.limits.length && served[0]) reports.get(served[0].id)!.limits.push(...r.limits);
    for (const sh of s.shops.slice(drivers * 2)) reports.get(sh.id)!.limits.push('livraison');
  } else {
    for (const shop of s.shops) {
      if (!openSlots(s, shop).some(Boolean)) continue;
      const plan = shop.managerId && s.founder.shopId !== shop.id ? managerPlan(s, shop, rng) : shop.plan;
      const workers: Worker[] = [...workersFor(s, shop.id), ...(fWorker && s.founder.shopId === shop.id ? [fWorker] : [])];
      const r = produce(s, shop.id, plan, workers);
      s = r.state;
      const rep = reports.get(shop.id)!;
      rep.made = r.made;
      rep.limits = r.limits;
      s = { ...s, monthDraft: { ...s.monthDraft, produced: s.monthDraft.produced + Object.values(r.made).reduce((a, x) => a + (x ?? 0), 0) } };
    }
  }

  // contrats et commandes de clients, pris sur le stock avant la vente
  const main = mainShopId(s);
  let contractRevenue = 0;
  if (main) {
    const c = deliverContracts(s, main);
    s = c.state;
    contractRevenue += c.revenue;
    const o = fulfilOrders(s, main);
    s = o.state;
    contractRevenue += o.revenue;
  }

  // vente
  let marketSold = false;
  for (const shop0 of s.shops) {
    const shop = s.shops.find(sh => sh.id === shop0.id)!;
    const open = openSlots(s, shop);
    const founderHere = s.founder.shopId === shop.id && founderAvailable(s);
    const sellers = sellersFor(s, shop.id, founderHere ? hours.sales : 0, open);
    const rep = reports.get(shop.id)!;
    if (!open.some(Boolean)) continue;
    if (sellers.length === 0) { rep.limits.push('personne'); continue; }
    const r = sellDay(s, shop.id, sellers, rng);
    s = accumulateRivals(r.state, shop.district, r.rivalCustomers, r.districtVisitors);
    Object.assign(rep, { customers: r.customers, served: r.served, leftQueue: r.leftQueue, stockouts: r.stockouts, sales: r.sales, revenue: r.revenue, satisfaction: r.satisfaction, share: r.share, soldOutAt: r.soldOutAt, bySegment: r.bySegment, qualitySold: r.qualitySold, open: true });
    if (DISTRICTS[shop.district].market && r.revenue > 0) marketSold = true;
  }
  if (marketSold) s = { ...s, stats: { ...s.stats, marketDays: s.stats.marketDays + 1 } };

  // soir : invendus
  let thrownTotal = 0;
  s = {
    ...s, shops: s.shops.map(shop => {
      const r = ageProducts(shop, s.day, p => shelfLife(shop, p));
      reports.get(shop.id)!.thrown = r.thrown;
      thrownTotal += r.thrown;
      return r.shop;
    }),
  };
  s = { ...s, stats: { ...s.stats, thrown: s.stats.thrown + thrownTotal }, monthDraft: { ...s.monthDraft, thrown: s.monthDraft.thrown + thrownTotal } };

  // équipe, fondateur, gestion
  const before = new Map(s.staff.map(e => [e.id, e]));
  s = updateStaff(s, {}, rng);
  const worked = founderAvailable(s) ? hours : { production: 0, sales: 0, admin: 0 };
  const dueAdmin = adminNeeded(s);
  s = updateFounder(s, worked);
  let backlog = Math.max(0, dueAdmin - worked.admin);
  const alerts: Alert[] = [];
  if (backlog > ADMIN.backlogLimit) {
    s = { ...s, cash: roundCents(s.cash - ADMIN.fine), monthDraft: { ...s.monthDraft, other: roundCents(s.monthDraft.other + ADMIN.fine) } };
    alerts.push({ kind: 'info', text: `Paperasse en retard : amende de ${formatMoney(ADMIN.fine)}.`, blocking: false });
    backlog = 0;
  }
  s = { ...s, adminBacklog: Math.round(backlog * 100) / 100, flags: { ...s.flags, supermarketHours: 0 } };

  // frais du jour
  s = applyCosts(s, 'day');
  const dayRevenue = roundCents([...reports.values()].reduce((a, r) => a + r.revenue, 0) + contractRevenue);
  const result = roundCents(s.cash - cashStart);
  if (marketSold && result > 0) s = { ...s, flags: { ...s.flags, marche_rentable: (s.flags.marche_rentable ?? 0) + 1 } };
  s = { ...s, monthDraft: { ...s.monthDraft, minCash: Math.min(s.monthDraft.minCash, s.cash) } };

  // solvabilité
  s = checkSolvency(s);
  const liquidated = s.liquidations > startLiquidations;

  // annonces du soir (démission, augmentation) via la carte d'événement
  if (!s.event) {
    const quitter = s.staff.find(e => e.leavingDay !== null && before.get(e.id)?.leavingDay === null);
    const asker = s.staff.find(e => e.raiseRequested && !before.get(e.id)?.raiseRequested);
    if (quitter) s = { ...s, event: { id: 'resignation_notice', data: { employee: quitter.id } } };
    else if (asker) s = { ...s, event: { id: 'raise_request', data: { employee: asker.id } } };
  }

  const shopReports = s.shops.map(sh => reports.get(sh.id) ?? blank(sh));
  const report: DayReport = {
    day: s0.day, weather: s.weather, byShop: liquidated ? [] : shopReports, revenue: dayRevenue, costs: roundCents(dayRevenue - result), result, cash: s.cash,
    founderEnergy: s.founder.energy, alerts, reasons: liquidated ? ['Liquidation : retour à l\u2019étal du marché avec 1 000 €.'] : reasons(s0, s, shopReports),
  };
  if (s.cash < -overdraftLimit(s)) alerts.push({ kind: 'overdraft', text: `Au-delà du découvert autorisé depuis ${s.overdraftDays} jour${s.overdraftDays > 1 ? 's' : ''} (30 au plus).`, blocking: true });
  if (s.founder.energy < 30 && founderAvailable(s)) alerts.push({ kind: 'energy', text: 'Vous êtes épuisé : travaillez moins pour éviter le burn-out.', blocking: false });
  if (liquidated) alerts.push({ kind: 'overdraft', text: 'L\u2019entreprise a été liquidée.', blocking: true });
  const shortage = ingredientShortage(s);
  if (shortage) alerts.push({ kind: 'ingredients', text: shortage, blocking: false });

  // lendemain
  s = updateChallenge(s, report);
  const next = { ...s, day: s.day + 1, effects: s.effects.filter(e => e.until > s.day + 1), history: [...s.history, report].slice(-HISTORY), stats: { ...s.stats, daysPlayed: s.stats.daysPlayed + 1 } };
  s = rollEvent(rollCustomerOrder(next, rng), rng);
  if (s.event && !next.event) alerts.push({ kind: 'event', text: 'Un événement demande votre attention.', blocking: true });
  if (s.orderOffers.length > next.orderOffers.length) alerts.push({ kind: 'order', text: 'Nouvelle commande d\u2019un client à accepter ou refuser.', blocking: false });
  const progressed = checkProgress(s, report);
  if (progressed.objectiveIndex > s.objectiveIndex) alerts.push({ kind: 'mission', text: 'Mission accomplie !', blocking: true });
  s = { ...progressed, rng: seed() };
  return { state: s, report };
}

function ingredientShortage(s: GameState): string | null {
  const need: Partial<Record<string, number>> = {};
  const plans = s.lab ? [s.lab.plan] : s.shops.map(sh => sh.plan);
  for (const plan of plans) for (const [p, q] of Object.entries(plan) as [ProductId, number][]) for (const [i, r] of Object.entries(PRODUCTS[p].recipe)) need[i] = (need[i] ?? 0) + q * (r ?? 0);
  const short = Object.entries(need).filter(([i, q]) => (q ?? 0) > 0 && ingredientQty(s, i as never) + s.orders.reduce((a, o) => a + (o.items[i as never] ?? 0), 0) < (q ?? 0));
  if (short.length === 0) return null;
  return `Ingrédients insuffisants pour le plan de demain : ${short.map(([i]) => i).join(', ')}.`;
}

function reasons(before: GameState, s: GameState, shops: ShopReport[]): string[] {
  const out: [number, string][] = [];
  const sum = (f: (r: ShopReport) => number) => shops.reduce((a, r) => a + f(r), 0);
  const stockouts = sum(r => r.stockouts);
  if (stockouts > 0) out.push([stockouts * 2, `Rupture de stock : ${stockouts} client${stockouts > 1 ? 's' : ''} n\u2019ont pas trouvé leur produit.`]);
  const left = sum(r => r.leftQueue);
  if (left > 0) out.push([left * 2, `File d\u2019attente : ${left} client${left > 1 ? 's' : ''} sont partis sans être servis.`]);
  const thrown = sum(r => r.thrown);
  if (thrown > 0) out.push([thrown, `${thrown} invendu${thrown > 1 ? 's' : ''} jeté${thrown > 1 ? 's' : ''} ce soir.`]);
  for (const r of shops) {
    if (r.open && r.qualitySold > 0 && displayQuality(r.qualitySold) < 5) out.push([(5 - displayQuality(r.qualitySold)) * 20, `Qualité moyenne faible (${displayQuality(r.qualitySold)}/10) : les clients vont voir ailleurs.`]);
    if (r.limits.includes('personne')) out.push([60, 'Personne pour tenir la boutique aujourd\u2019hui.']);
    if (r.limits.includes('oven')) out.push([25, 'Le four était plein : production limitée.']);
    if (r.limits.includes('labor')) out.push([25, 'Pas assez de bras pour tout le plan de production.']);
    if (r.limits.includes('ingredients')) out.push([30, 'Ingrédients manquants : production limitée.']);
    if (r.limits.includes('livraison')) out.push([40, 'Boutique non livrée : il manque un livreur.']);
  }
  const shopsOpen = shops.filter(r => r.open);
  const priceIdx = Object.entries(s.prices).filter(([p]) => s.recipes.includes(p as ProductId)).map(([p, v]) => (v ?? 0) / PRODUCTS[p as ProductId].refPrice);
  const meanIdx = priceIdx.length ? priceIdx.reduce((a, x) => a + x, 0) / priceIdx.length : 1;
  if (meanIdx > 1.3 && shopsOpen.length) out.push([(meanIdx - 1) * 60, `Vos prix sont ${Math.round((meanIdx - 1) * 100)} % au-dessus du marché.`]);
  for (const r of s.rivals) {
    if (r.promoUntil !== null && s.day < r.promoUntil && s.shops.some(sh => sh.district === r.district)) out.push([30, `Promotion en cours chez ${RIVALS[r.id].name}.`]);
  }
  if (s.weather === 'pluie' && shopsOpen.length) out.push([15, 'Pluie : moins de passants.']);
  if (s.weather === 'canicule' && shopsOpen.length) out.push([15, 'Canicule : on achète moins de pain, plus de sandwichs.']);
  if (s.weather === 'froid' && shopsOpen.length) out.push([10, 'Froid : les viennoiseries partent mieux.']);
  if (before.founder.burnoutUntil !== null && before.day < before.founder.burnoutUntil) out.push([100, 'Vous êtes en burn-out : repos forcé.']);
  else if (s.founder.burnoutUntil !== null && s.founder.burnoutUntil > s.day) out.push([100, 'Burn-out : vous êtes arrêté 7 jours.']);
  if (shopsOpen.length === 0 && shops.length > 0 && out.length === 0) out.push([1, 'Boutique fermée aujourd\u2019hui.']);
  return out.sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, t]) => t);
}

export type AdvanceTarget = 'monday' | 'month-end' | 'day';

/** Enchaîne les jours jusqu'à lundi ou au 1er du mois suivant ; s'arrête sur toute décision. */
export function advanceUntil(s0: GameState, target: AdvanceTarget): { state: GameState; reports: DayReport[]; stoppedBy: Alert | null } {
  const reports: DayReport[] = [];
  let s = s0;
  for (let i = 0; i < 40; i++) {
    if (s.event) return { state: s, reports, stoppedBy: reports.length ? { kind: 'event', text: 'Un événement demande votre attention.', blocking: true } : null };
    const r = resolveDay(s);
    s = r.state;
    reports.push(r.report);
    const block = r.report.alerts.find(a => a.blocking);
    if (block) return { state: s, reports, stoppedBy: block };
    const d = dateOf(s.day);
    if (target === 'day' || (target === 'monday' && d.weekday === 0) || (target === 'month-end' && d.dayOfMonth === 1)) break;
  }
  return { state: s, reports, stoppedBy: null };
}
