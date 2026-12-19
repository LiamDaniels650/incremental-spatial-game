import { dateOf } from './calendar';
import { PRODUCTS } from '../content/products';
import { RIVALS } from '../content/districts';
import { START_CASH } from '../content/finance';
import type { Founder, GameState, MonthReport, RivalState, Shop } from './types';

export const CURRENT_VERSION = 1;

export function emptyMonth(day: number): MonthReport {
  const d = dateOf(day);
  return {
    year: d.year, month: d.month, revenue: 0, ingredients: 0, wages: 0, rent: 0, other: 0, result: 0, cashEnd: 0,
    share: {}, sales: {}, produced: 0, thrown: 0, segments: {}, qualitySum: 0, qualityCount: 0,
    ordersDone: 0, ordersMissed: 0, moraleMin: 100, minCash: Infinity, maxFounderHours: 0,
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
const START_RECIPES = ['baguette', 'campagne', 'croissant', 'cookie'] as const;
const START_PRICES = Object.fromEntries(START_RECIPES.map(id => [id, PRODUCTS[id].refPrice]));
const MARKET_RIVAL: RivalState = {
  id: 'fournil_marche', district: 'marche', priceIndex: RIVALS.fournil_marche.priceIndex, promoUntil: null, reputation: RIVALS.fournil_marche.reputation,
  shareHistory: [], lowMonths: 0, closedSince: null,
};

export function newGame(seed: number): GameState {
  return {
    version: CURRENT_VERSION, seed, rng: (Math.imul(seed, 0x9e3779b1) ^ 0x5bd1e995) | 0, day: 0, stage: 1, cash: START_CASH,
    founder: newFounder(), shops: [marketStall()], lab: null,
    ingredients: {}, orders: [], standingOrders: [],
    recipes: [...START_RECIPES], trainings: [], prices: { ...START_PRICES },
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
