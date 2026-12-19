import type {
  Craft, DayReport, DistrictId, EquipmentCategory, EquipmentId, GameState, IngredientId, LoanId, MarketingId, ProductId,
  RivalId, RoleId, SegmentId, Stage, SupplierId, TraitId, TrainingId,
} from '../core/types';

export type { Tier } from '../core/types';
import type { Tier } from '../core/types';

export interface IngredientDef { id: IngredientId; name: string; unit: string; price: number; perishable: boolean }

export interface SupplierDef {
  id: SupplierId; name: string; tier: Tier; priceFactor: number; prices?: Partial<Record<IngredientId, number>>;
  leadDays: number; minimum: number; ingredients: IngredientId[]; stage: Stage; costsFounderHour?: boolean;
}

export interface ProductDef {
  id: ProductId; name: string; plural: string; recipe: Partial<Record<IngredientId, number>>;
  minutes: number; oven: number; shelfLife: number; refPrice: number; craft: Craft;
  unlock: { training?: TrainingId; stage?: Stage }; onlyMonth?: number; contractOnly?: boolean;
}

export interface TrainingDef { id: TrainingId; name: string; price: number; level: number; product: ProductId }

export interface BasketItem { product: ProductId; p: number; qty: number }
export interface SegmentDef {
  id: SegmentId; name: string; slots: [number, number, number, number]; days: number[];
  alpha: number; beta: number; patience: number; basket: BasketItem[]; seasonal: Partial<Record<number, number>>;
}

export interface DistrictDef {
  id: DistrictId; name: string; description: string; visitors: Partial<Record<SegmentId, number>>;
  rent: number; keyMoney: number; rivals: RivalId[]; market?: boolean;
}

export interface RivalDef {
  id: RivalId; name: string; style: string; quality: number; priceIndex: number; reputation: number;
  crafts: Craft[]; openDays: number[]; marketDaysOnly?: boolean;
}

export interface RoleDef { id: RoleId; name: string; salaries: number[]; stage: Stage; crafts: Craft[] }
export interface TraitDef { id: TraitId; name: string; description: string }

export interface EquipmentDef {
  id: EquipmentId; name: string; category: EquipmentCategory; price: number; stage: Stage; description: string;
  ovenCapacity?: number;
  timeFactors?: { craft?: Craft; products?: ProductId[]; factor: number }[];
  qualityFactor?: { craft?: Craft; factor: number };
  perceived?: number; shelfBonus?: { craft?: Craft; days: number }; service?: number; suggestions?: boolean;
}

export interface MarketingDef { id: MarketingId; name: string; price: number; description: string; stage: Stage }

export interface LoanDef { id: LoanId; name: string; max: number; rate: number; months: number; description: string }

export interface EventChoice {
  label: string;
  detail(s: GameState): string;
  apply(s: GameState, rand: () => number): GameState;
}
export interface EventDef {
  id: string; title: string; text: string; stage: Stage; onlyStage1?: boolean;
  condition?(s: GameState): boolean;
  choices: EventChoice[];
}

export interface ObjectiveDef {
  text: string; check(s: GameState): boolean; reward?: { cash: number };
  progress?(s: GameState): [number, number];
}

export interface AchievementDef { id: string; name: string; description: string; check(s: GameState, report?: DayReport): boolean }

export interface ChallengeTemplate { id: string; minStage: Stage }
export interface ContractTemplate { client: string; product: ProductId; perDay: number; schoolOnly?: boolean }
