import type { EffectTarget, GameState, ModuleId, ResourceId } from '../core/types';

export type Condition =
  | { kind: 'start' }
  | { kind: 'research'; id: string }
  | { kind: 'produced'; resource: ResourceId; amount: number }
  | { kind: 'refoundations'; count: number }
  | { kind: 'era'; era: number };

export type Output = ResourceId | 'energy' | 'crew';

export interface ModuleDef {
  id: ModuleId; name: string; icon: string; description: string;
  baseCost: Partial<Record<ResourceId, number>>; growth: number;
  produces: Partial<Record<Output, number>>;
  consumes: Partial<Record<ResourceId | 'energy', number>>;
  crew: number; unlock: Condition; edgeOnly?: boolean; fixed?: boolean;
  /** module de production d'oxygène / d'énergie insensible au manque d'oxygène */
  oxygenImmune?: boolean;
  /** production de secours, seulement quand la station ne produit plus aucune énergie (anti-blocage) */
  emergency?: Partial<Record<ResourceId, number>>;
}

export type ResearchEffect =
  | { kind: 'mult'; target: ModuleId | 'all' | 'energy'; factor: number }
  | { kind: 'costMult'; factor: number }
  | { kind: 'offlineCap'; hours: number }
  | { kind: 'gridSize'; size: number }
  | { kind: 'era'; era: number }
  | { kind: 'eventRate'; factor: number };

export interface ResearchDef {
  id: string; name: string; description: string; era: number;
  cost: Partial<Record<ResourceId, number>>; requires: string[]; effects: ResearchEffect[];
}

export interface SynergyDef { id: string; sources: ModuleId[]; targets: ModuleId[]; bonus: number; unlock: Condition; label: string }

export type EventEffect =
  | { kind: 'gain' | 'cost'; resource: ResourceId; seconds: number }
  | { kind: 'mult'; target: EffectTarget | ModuleId[]; factor: number; duration: number; delay?: number }
  | { kind: 'disableBay'; module?: ModuleId; duration: number }
  | { kind: 'chance'; p: number; then: EventEffect[]; else: EventEffect[] }
  | { kind: 'plans'; amount: number };

export interface ChoiceDef { label: string; requires?: ModuleId; effects: EventEffect[] }
export interface EventCondition { owns?: ModuleId; refoundations?: number }
export interface EventDef { id: string; title: string; text: string; condition: EventCondition; weight: number; choices: ChoiceDef[] }

export interface UpgradeDef { id: string; name: string; description: string; cost: (level: number) => number; maxLevel: number }

export type Reward = Partial<Record<ResourceId | 'plans', number>>;
export interface ObjectiveDef { text: string; check: (s: GameState) => boolean; reward: Reward; progress?: (s: GameState) => [number, number] }
export interface AchievementDef { id: string; name: string; description: string; check: (s: GameState, ctx: { offlineSeconds: number }) => boolean }
