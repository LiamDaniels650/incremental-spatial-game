import type { LoanId, Stage } from '../core/types';
import type { LoanDef } from './types';

export const START_CASH = 3000;
export const OVERDRAFT: Record<Stage, number> = { 1: 500, 2: 3000, 3: 15000 };
export const OVERDRAFT_RATE = 0.12;
export const TAX_RATE = 0.25;
export const INSURANCE = { 1: 0, 2: 60, 3: 150 } as const; // étape 3 : par boutique
export const ACCOUNTANT = { price: 150, hoursPerWeek: 3 };
export const ADMIN = { base: 0.5, perEmployee: 0.2, backlogLimit: 20, fine: 300 };
export const MARKET_FEE = 25;
export const ELECTRICITY_PER_OVEN_PLACE = 0.02;
export const BANKRUPTCY_DAYS = 30;
export const LIQUIDATION_CASH = 1000;

export const LOANS: Record<LoanId, LoanDef> = {
  pret_honneur: { id: 'pret_honneur', name: 'Prêt d’honneur', max: 8000, rate: 0, months: 36, description: 'Sans intérêt, une fois, pendant les débuts.' },
  pret_creation: { id: 'pret_creation', name: 'Prêt de création', max: 80000, rate: 0.045, months: 60, description: 'Pour ouvrir la boutique : jusqu’à 4 fois votre trésorerie.' },
  pret_equipement: { id: 'pret_equipement', name: 'Prêt d’équipement', max: 30000, rate: 0.05, months: 48, description: 'Si vos 3 derniers mois sont rentables en moyenne.' },
  pret_developpement: { id: 'pret_developpement', name: 'Prêt de développement', max: 200000, rate: 0.055, months: 84, description: 'Si la mensualité reste sous 30 % de votre marge mensuelle.' },
};

export const INVESTORS = {
  angel: { id: 'angel' as const, name: 'Business angel', share: 0.15, minValuation: 150000 },
  fonds: { id: 'fonds' as const, name: 'Fonds régional', share: 0.25, minValuation: 600000 },
};

export const STAGE_RULES = {
  shopMarketDays: 10,
  companyRevenue: 20000,
  /** un premier exercice : un an de boutique avant la société */
  companyShopDays: 365,
  companyEmployees: 3,
  companyCost: 1500,
  labPrice: 40000,
  labRent: 1200,
  maxShops: 3,
  depositMonths: 3,
  /** Le fournil fait partie du bail : une boutique a au moins ce four. */
  shopOven: 'four_ventile' as const,
};
