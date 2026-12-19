// §13 — Argent : découvert, agios, prêts, frais, impôt, faillite, investisseurs.
import { dateOf } from '../core/calendar';
import { roundCents } from '../core/format';
import { emptyMonth, newGame } from '../core/state';
import type { GameState, InvestorId, LoanId } from '../core/types';
import { DISTRICTS } from '../content/districts';
import { MARKETING } from '../content/equipment';
import { ACCOUNTANT, BANKRUPTCY_DAYS, INSURANCE, INVESTORS, LIQUIDATION_CASH, LOANS, MARKET_FEE, OVERDRAFT, OVERDRAFT_RATE, STAGE_RULES, TAX_RATE } from '../content/finance';
import { valuation } from '../content/objectives';
import { openSlots } from './customers';
import { dailyWages } from './staff';

export { valuation };

const SAFEGUARD_DAYS = 182;

export const overdraftLimit = (s: GameState) => OVERDRAFT[s.stage];

export function monthlyPayment(principal: number, rate: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  if (rate === 0) return roundCents(principal / months);
  const t = rate / 12;
  return roundCents((principal * t) / (1 - (1 + t) ** -months));
}

const meanResult = (s: GameState, n = 3) => {
  const m = s.months.slice(-n);
  return m.length ? m.reduce((a, x) => a + x.result, 0) / m.length : 0;
};

export function maxLoan(s: GameState, id: LoanId): number {
  if (s.loans.some(l => l.id === id)) return 0;
  const def = LOANS[id];
  switch (id) {
    case 'pret_honneur':
      return s.stage === 1 && !s.loansTaken.includes(id) ? def.max : 0;
    case 'pret_creation':
      return !s.loansTaken.includes(id) && (s.stage === 2 || (s.stage === 1 && s.stats.marketDays >= STAGE_RULES.shopMarketDays)) ? roundCents(Math.min(def.max, 4 * Math.max(0, s.cash))) : 0;
    case 'pret_equipement':
      return s.stage >= 2 && s.months.length > 0 && meanResult(s) > 0 ? def.max : 0;
    case 'pret_developpement': {
      if (s.stage < 3) return 0;
      const margin = meanResult(s) + s.loans.reduce((a, l) => a + l.monthly, 0);
      const pay = 0.3 * margin - s.loans.reduce((a, l) => a + l.monthly, 0);
      if (pay <= 0) return 0;
      const t = def.rate / 12;
      return Math.floor(Math.min(def.max, (pay * (1 - (1 + t) ** -def.months)) / t));
    }
  }
}

export const canBorrow = (s: GameState, id: LoanId, amount: number) => amount > 0 && amount <= maxLoan(s, id);

export function borrow(s: GameState, id: LoanId, amount: number): GameState {
  if (!canBorrow(s, id, amount)) return s;
  const def = LOANS[id];
  return {
    ...s, cash: roundCents(s.cash + amount),
    loans: [...s.loans, { id, principal: amount, remaining: amount, rate: def.rate, months: def.months, monthly: monthlyPayment(amount, def.rate, def.months), suspendedUntil: null, surcharge: 0 }],
    loansTaken: s.loansTaken.includes(id) ? s.loansTaken : [...s.loansTaken, id],
  };
}

export function repay(s: GameState, id: LoanId): GameState {
  const loan = s.loans.find(l => l.id === id);
  if (!loan || s.cash - loan.remaining < -overdraftLimit(s)) return s;
  return { ...s, cash: roundCents(s.cash - loan.remaining), loans: s.loans.filter(l => l.id !== id) };
}

function marketToday(s: GameState): boolean {
  const stall = s.shops.find(sh => DISTRICTS[sh.district].market);
  return !!stall && openSlots(s, stall).some(Boolean);
}

export function dailyCosts(s: GameState, worked: Record<string, number> = {}): { wages: number; agios: number; marketing: number; market: number } {
  return {
    wages: dailyWages(s, worked),
    agios: s.cash < 0 ? (-s.cash * OVERDRAFT_RATE) / 365 : 0,
    marketing: 0,
    market: marketToday(s) ? MARKET_FEE : 0,
  };
}

const loanDue = (s: GameState, l: GameState['loans'][number]) => (l.suspendedUntil !== null && s.day < l.suspendedUntil ? 0 : roundCents(l.monthly * (1 + l.surcharge)));

export function monthlyCosts(s: GameState): { rent: number; loans: number; insurance: number; accountant: number; panneau: number } {
  const shops = s.shops.filter(sh => !DISTRICTS[sh.district].market);
  return {
    rent: shops.reduce((a, sh) => a + DISTRICTS[sh.district].rent, 0) + (s.lab ? STAGE_RULES.labRent : 0),
    loans: roundCents(s.loans.reduce((a, l) => a + loanDue(s, l), 0)),
    insurance: s.stage === 3 ? INSURANCE[3] * shops.length : INSURANCE[s.stage],
    accountant: s.flags.comptable ? ACCOUNTANT.price : 0,
    panneau: s.marketing.panneau.length * MARKETING.panneau.price,
  };
}

export function applyCosts(s: GameState, kind: 'day' | 'month', worked: Record<string, number> = {}): GameState {
  const md = s.monthDraft;
  if (kind === 'day') {
    const c = dailyCosts(s, worked);
    const total = roundCents(c.wages + c.agios + c.marketing + c.market);
    return { ...s, cash: roundCents(s.cash - total), monthDraft: { ...md, wages: roundCents(md.wages + c.wages), other: roundCents(md.other + c.agios + c.marketing + c.market) } };
  }
  const c = monthlyCosts(s);
  const total = roundCents(c.rent + c.loans + c.insurance + c.accountant + c.panneau);
  const loans = s.loans.map(l => {
    const due = loanDue(s, l);
    if (due <= 0) return l;
    const interest = (l.remaining * l.rate) / 12;
    return { ...l, remaining: roundCents(Math.max(0, l.remaining - (due - interest))) };
  }).filter(l => l.remaining > 0.01);
  return {
    ...s, cash: roundCents(s.cash - total), loans,
    monthDraft: { ...md, rent: roundCents(md.rent + c.rent), other: roundCents(md.other + c.loans + c.insurance + c.accountant + c.panneau) },
  };
}

export function yearlyTax(s: GameState): GameState {
  const tax = s.yearResult > 0 ? roundCents(s.yearResult * TAX_RATE) : 0;
  return { ...s, cash: roundCents(s.cash - tax), yearResult: 0, monthDraft: { ...s.monthDraft, other: roundCents(s.monthDraft.other + tax) } };
}

/** Compte les jours au-delà du découvert ; à 30 : sauvegarde (une fois) puis liquidation. */
export function checkSolvency(s: GameState): GameState {
  let out = s;
  if (out.safeguardUntil !== null && out.day >= out.safeguardUntil) out = { ...out, safeguardUntil: null, flags: { ...out.flags, sauvegardeSortie: 1 } };
  const over = out.cash < -overdraftLimit(out);
  out = { ...out, overdraftDays: over ? out.overdraftDays + 1 : 0 };
  if (out.overdraftDays < BANKRUPTCY_DAYS) return out;
  if (out.safeguards === 0) return out.event?.id === 'sauvegarde' ? out : { ...out, event: { id: 'sauvegarde' } };
  return liquidate(out);
}

export function acceptSafeguard(s: GameState): GameState {
  return {
    ...s,
    cash: Math.max(0, s.cash),
    loans: s.loans.map(l => ({ ...l, suspendedUntil: s.day + SAFEGUARD_DAYS, surcharge: 0.1 })),
    shops: s.shops.map(sh => ({ ...sh, reputation: Math.max(0, sh.reputation - 15) })),
    safeguards: s.safeguards + 1, safeguardUntil: s.day + SAFEGUARD_DAYS, overdraftDays: 0, event: null,
  };
}

/** Liquidation : on recommence à l'étal avec 1 000 €, le fondateur garde ses compétences, la date continue. */
export function liquidate(s: GameState): GameState {
  const fresh = newGame(s.seed);
  const { boutique_jour: _b, ...flags } = s.flags;
  return {
    ...fresh, rng: s.rng, day: s.day, cash: LIQUIDATION_CASH,
    founder: { ...fresh.founder, skills: s.founder.skills },
    liquidations: s.liquidations + 1, safeguards: s.safeguards,
    achievements: s.achievements, objectiveIndex: s.objectiveIndex, stats: s.stats, settings: s.settings,
    flags: { ...flags, liquidationDay: s.day }, lastEventDay: s.day, monthDraft: emptyMonth(s.day),
    weather: s.weather,
  };
}

export function canRaise(s: GameState, investor: InvestorId): boolean {
  if (s.stage < 3 || s.investors.includes(investor)) return false;
  if (investor === 'fonds' && !s.investors.includes('angel')) return false;
  return valuation(s) >= INVESTORS[investor].minValuation;
}

export function raiseFunds(s: GameState, investor: InvestorId): GameState {
  if (!canRaise(s, investor)) return s;
  const share = INVESTORS[investor].share;
  return { ...s, cash: roundCents(s.cash + valuation(s) * share), ownership: Math.round((s.ownership - share) * 1e6) / 1e6, investors: [...s.investors, investor] };
}

export const isFirstOfYear = (s: GameState) => { const d = dateOf(s.day); return d.month === 1 && d.dayOfMonth === 1; };
