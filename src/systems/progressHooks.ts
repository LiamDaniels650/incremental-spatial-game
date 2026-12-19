// Points d'accroche des défis et des missions (Task 11) : identité pour l'instant.
import type { DayReport, GameState } from '../core/types';

export const checkProgress = (s: GameState, _report?: DayReport): GameState => s;
export const newChallenge = (s: GameState, _rng: () => number): GameState => s;
export const settleChallenge = (s: GameState): GameState => s;
export const updateChallenge = (s: GameState, _report: DayReport): GameState => s;
