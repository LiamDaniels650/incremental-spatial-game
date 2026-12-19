import type { Decimal } from './decimal';

export type ResourceId = 'ore' | 'oxygen' | 'research' | 'metal' | 'components';
export const RESOURCE_IDS: ResourceId[] = ['ore', 'oxygen', 'research', 'metal', 'components'];

export type ModuleId = 'command' | 'drill' | 'solar' | 'recycler' | 'quarters' | 'lab' | 'refinery' | 'deep_drill'
  | 'hydro' | 'fusion' | 'datacenter' | 'battery' | 'assembler' | 'spaceport' | 'shield' | 'garden' | 'ice' | 'wind'
  | 'geothermal' | 'smelter' | 'observatory' | 'drone_bay' | 'cryo' | 'antimatter';

export type EffectTarget = ModuleId | 'all' | 'energyUse' | 'crew';
export type Cost = Partial<Record<ResourceId, Decimal>>;

export interface Bay { module: ModuleId; level: number; disabledUntil: number }
export interface Grid { size: number; bays: (Bay | null)[] }
export interface Effect { target: EffectTarget; factor: number; endsAt: number; startsAt?: number }
export interface ActiveEvent { id: string; magnitude: number; durationScale: number; expiresAt: number }

export interface Stats {
  activeTime: number; offlineTime: number;
  produced: Record<ResourceId, Decimal>; producedRun: Record<ResourceId, Decimal>;
  eventsResolved: number; longestOffline: number; maxLevel: number; oxygenOutThisRun: boolean;
}

export interface Prestige { plans: Decimal; plansEver: Decimal; upgrades: Record<string, number>; refoundations: number }

export interface GameState {
  version: number; seed: number; clock: number; lastTick: number;
  resources: Record<ResourceId, Decimal>; grid: Grid; research: string[]; effects: Effect[];
  event: ActiveEvent | null; nextEventAt: number; objectiveIndex: number; achievements: string[];
  stats: Stats; prestige: Prestige; settings: { buyAmount: 1 | 10 | 'max' };
}
