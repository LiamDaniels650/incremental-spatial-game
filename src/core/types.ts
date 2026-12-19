// Types de l'état de jeu. Les identifiants correspondent au contenu (src/content), vérifié par tests/content.test.ts.

export type IngredientId = 'farine' | 'beurre' | 'sucre' | 'oeufs' | 'chocolat' | 'levure' | 'lait' | 'creme' | 'fruits' | 'amandes' | 'garniture';
export type SupplierId = 'supermarche' | 'grossiste' | 'minoterie' | 'cremerie' | 'chocolatier';
export type ProductId = 'baguette' | 'campagne' | 'croissant' | 'cookie' | 'pain_choc' | 'tarte' | 'eclair' | 'sandwich' | 'macarons' | 'gateau' | 'galette' | 'plateau';
export type TrainingId = 'viennoiseries' | 'tartes' | 'choux' | 'galettes' | 'macarons' | 'entremets';
export type SegmentId = 'habitants' | 'actifs' | 'familles' | 'gourmets' | 'etudiants';
export type DistrictId = 'marche' | 'tilleuls' | 'centre' | 'affaires' | 'campus' | 'gare';
export type RivalId = 'fournil_marche' | 'martin' | 'patisserie_marche' | 'pains_co' | 'snack_express' | 'superette' | 'relais_gare';
export type RoleId = 'boulanger' | 'patissier' | 'vendeur' | 'apprenti' | 'livreur' | 'gerant';
export type TraitId = 'matinal' | 'perfectionniste' | 'rapide' | 'souriant' | 'fiable' | 'ambitieux' | 'raleur' | 'apprenant' | 'polyvalent' | 'fragile' | 'loyal';
export type EquipmentId = 'four_domestique' | 'four_ventile' | 'four_sole' | 'four_rotatif' | 'petrin' | 'petrin_batteur' | 'laminoir'
  | 'vitrine' | 'vitrine_froide' | 'chambre_froide' | 'caisse_rapide' | 'logiciel';
export type EquipmentCategory = 'four' | 'petrin' | 'laminoir' | 'vitrine' | 'froid' | 'caisse' | 'logiciel';
export type MarketingId = 'flyers' | 'journal' | 'panneau' | 'reseaux' | 'degustation' | 'fidelite';
export type LoanId = 'pret_honneur' | 'pret_creation' | 'pret_equipement' | 'pret_developpement';
export type InvestorId = 'angel' | 'fonds';
export type Craft = 'pain' | 'patisserie';
export type FounderSkill = Craft | 'vente' | 'gestion';
export type Stage = 1 | 2 | 3;
export type Slot = 0 | 1 | 2 | 3;

export type Tier = 'standard' | 'bio' | 'premium';
export interface Lot { qty: number; expires: number | null; tier: Tier }
/** q = qualité de base à la sortie du four (avant âge et vitrine). */
export interface ProductLot { qty: number; made: number; q: number }

export interface Shop {
  id: string;
  district: DistrictId;
  slots: [boolean, boolean, boolean, boolean];
  openDays: boolean[]; // 7 jours, 0 = lundi
  equipment: Partial<Record<EquipmentCategory, EquipmentId>>;
  stock: Partial<Record<ProductId, ProductLot[]>>;
  plan: Partial<Record<ProductId, number>>;
  reputation: number;
  loyalty: number;
  managerId: string | null;
  deposit: number;
  serviceBoost: number;
}

export interface FounderHours { production: number; sales: number; admin: number }

export interface Founder {
  energy: number;
  skills: Record<FounderSkill, { level: number; xp: number }>;
  hours: FounderHours | 'auto';
  shopId: string;
  consecutiveDays: number;
  burnoutUntil: number | null;
}

export interface Employee {
  id: string; firstName: string; lastName: string;
  role: RoleId; level: number; xp: number; speed: number; traits: TraitId[];
  salary: number; morale: number; shopId: string; restDays: [number, number];
  hiredDay: number; sickUntil: number | null; leavingDay: number | null;
  raiseRequested: boolean; lastRaiseDay: number;
}

export type Candidate = Omit<Employee, 'shopId' | 'hiredDay' | 'morale' | 'sickUntil' | 'leavingDay' | 'raiseRequested' | 'lastRaiseDay' | 'xp'> & { expires: number };

export interface Order { supplier: SupplierId; items: Partial<Record<IngredientId, number>>; arrives: number; cost: number }
export interface StandingOrder { ingredient: IngredientId; supplier: SupplierId; min: number; target: number }

export interface Loan { id: LoanId; principal: number; remaining: number; rate: number; months: number; monthly: number; suspendedUntil: number | null; surcharge: number }

export interface RivalState {
  id: RivalId; district: DistrictId; priceIndex: number; promoUntil: number | null;
  reputation: number; shareHistory: number[]; lowMonths: number; closedSince: number | null;
  /** Clients et visiteurs du quartier cumulés sur le mois en cours (pour la part de marché). */
  monthCustomers?: number; monthVisitors?: number;
}

/** Effet temporaire : actif quand from ≤ jour < until. Sortes : visitors, price, oven, ingredientPrice, closedSlots (masque), closedDay, noonBonus, marketing, founderAbsent. */
export interface TimedEffect {
  kind: string; value: number; until: number; from?: number;
  district?: DistrictId; segment?: SegmentId; product?: ProductId; ingredient?: IngredientId; shopId?: string;
}

export interface Contract { id: string; client: string; product: ProductId; perDay: number; price: number; until: number; penalty: number; schoolOnly?: boolean }
export interface CustomerOrder { id: string; client: string; product: ProductId; qty: number; due: number; price: number; penalty?: number; repLoss?: number; wedding?: boolean }

export interface Challenge {
  template: string; text: string; product?: ProductId; segment?: string;
  target: number; reward: { cash?: number; reputation?: number }; progress: number; failed: boolean; month: number;
}

export interface PendingEvent { id: string; data?: Record<string, number | string> }

export interface Alert { kind: 'ingredients' | 'overdraft' | 'resignation' | 'energy' | 'raise' | 'mission' | 'event' | 'order' | 'info'; text: string; blocking: boolean }

export interface ShopReport {
  shopId: string; customers: number; served: number; leftQueue: number; stockouts: number;
  sales: Partial<Record<ProductId, number>>; revenue: number; made: Partial<Record<ProductId, number>>;
  thrown: number; limits: string[]; satisfaction: number; share: number; soldOutAt: Slot | null;
  bySegment: Partial<Record<SegmentId, number>>; qualitySold: number; open: boolean;
}

export interface DayReport {
  day: number; weather: string; byShop: ShopReport[];
  revenue: number; costs: number; result: number; cash: number; founderEnergy: number;
  alerts: Alert[]; reasons: string[];
}

export interface MonthReport {
  year: number; month: number; revenue: number; ingredients: number; wages: number; rent: number; other: number;
  result: number; cashEnd: number; share: Partial<Record<DistrictId, number>>;
  sales: Partial<Record<ProductId, number>>; produced: number; thrown: number;
  segments: Partial<Record<SegmentId, number>>; qualitySum: number; qualityCount: number;
  ordersDone: number; ordersMissed: number; moraleMin: number; minCash: number; maxFounderHours: number;
}

export interface Stats { sold: number; revenue: number; marketDays: number; thrown: number; burnouts: number; daysPlayed: number }

export interface GameState {
  version: number; seed: number; rng: number; day: number; stage: Stage; cash: number;
  founder: Founder; shops: Shop[];
  lab: { equipment: Shop['equipment']; plan: Shop['plan'] } | null;
  ingredients: Partial<Record<IngredientId, Lot[]>>;
  orders: Order[]; standingOrders: StandingOrder[];
  recipes: ProductId[]; trainings: TrainingId[]; prices: Partial<Record<ProductId, number>>;
  staff: Employee[]; candidates: Candidate[];
  loans: Loan[]; loansTaken: LoanId[]; overdraftDays: number; safeguards: number; liquidations: number; safeguardUntil: number | null;
  rivals: RivalState[]; effects: TimedEffect[];
  marketing: { panneau: string[]; reseaux: boolean; fidelite: boolean };
  event: PendingEvent | null; lastEventDay: number;
  contracts: Contract[]; contractOffers: Contract[];
  customerOrders: CustomerOrder[]; orderOffers: CustomerOrder[];
  challenge: Challenge | null;
  ownership: number; investors: InvestorId[];
  adminBacklog: number; weather: string;
  history: DayReport[]; months: MonthReport[]; monthDraft: MonthReport; yearResult: number;
  stats: Stats; objectiveIndex: number; achievements: string[]; flags: Record<string, number>;
  settings: { autoPlan: boolean };
}
