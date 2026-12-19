import { dateOf } from './calendar';
import type { Founder, GameState, MonthReport, RivalState, Shop } from './types';

export const CURRENT_VERSION = 1;

export function emptyMonth(day: number): MonthReport {
  const d = dateOf(day);
  return {
    year: d.year, month: d.month, revenue: 0, ingredients: 0, wages: 0, rent: 0, other: 0, result: 0, cashEnd: 0,
    share: {}, sales: {}, produced: 0, thrown: 0, segments: {}, qualitySum: 0, qualityCount: 0,
    ordersDone: 0, ordersMissed: 0, moraleMin: 100,
  };
}

export function newFounder(skills?: Founder['skills']): Founder {
  return {
    energy: 100,
    skills: skills ?? { pain: { level: 2, xp: 0 }, patisserie: { level: 1, xp: 0 }, vente: { level: 2, xp: 0 }, gestion: { level: 1, xp: 0 } },
    hours: 'auto', shopId: 'marche', consecutiveDays: 0, burnoutUntil: null,
  };
}

export function marketStall(): Shop {
  return {
    id: 'marche', district: 'marche', slots: [true, true, false, false],
    openDays: [false, false, true, false, false, true, false],
    equipment: { four: 'four_domestique' }, stock: {}, plan: {},
    reputation: 50, loyalty: 0, managerId: null, deposit: 0, serviceBoost: 1,
  };
}

// Valeurs reprises du contenu (§4 prix de référence, §8 concurrent du marché) ; le contenu les vérifie.
const START_PRICES = { baguette: 1.2, campagne: 3.8, croissant: 1.3, cookie: 2.2 };
const MARKET_RIVAL: RivalState = {
  id: 'fournil_marche', district: 'marche', priceIndex: 1, promoUntil: null, reputation: 55,
  shareHistory: [], lowMonths: 0, closedSince: null,
};

export function newGame(seed: number): GameState {
  return {
    version: CURRENT_VERSION, seed, rng: (Math.imul(seed, 0x9e3779b1) ^ 0x5bd1e995) | 0, day: 0, stage: 1, cash: 3000,
    founder: newFounder(), shops: [marketStall()], lab: null,
    ingredients: {}, orders: [], standingOrders: [],
    recipes: ['baguette', 'campagne', 'croissant', 'cookie'], trainings: [], prices: { ...START_PRICES },
    staff: [], candidates: [],
    loans: [], loansTaken: [], overdraftDays: 0, safeguards: 0, liquidations: 0, safeguardUntil: null,
    rivals: [{ ...MARKET_RIVAL }], effects: [],
    marketing: { panneau: [], reseaux: false, fidelite: false },
    event: null, lastEventDay: -100,
    contracts: [], contractOffers: [], customerOrders: [], orderOffers: [], challenge: null,
    ownership: 1, investors: [], adminBacklog: 0, weather: 'beau',
    history: [], months: [], monthDraft: emptyMonth(0), yearResult: 0,
    stats: { sold: 0, revenue: 0, marketDays: 0, thrown: 0, burnouts: 0, daysPlayed: 0 },
    objectiveIndex: 0, achievements: [], flags: {}, settings: { autoPlan: false },
  };
}
