import type { GameState, ModuleId } from '../core/types';

export const owns = (s: GameState, id: ModuleId) => s.grid.bays.some(b => b?.module === id);
export const levelOf = (s: GameState, id: ModuleId) => s.grid.bays.reduce((m, b) => (b?.module === id ? Math.max(m, b.level) : m), 0);
export const totalLevels = (s: GameState) => s.grid.bays.reduce((n, b) => n + (b && b.module !== 'command' ? b.level : 0), 0);
export const has = (s: GameState, id: string) => s.research.includes(id);
export const gridFull = (s: GameState) => s.grid.bays.every(b => b !== null);
