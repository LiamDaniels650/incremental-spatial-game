import { newGame } from '../core/state';
import type { GameState } from '../core/types';

export interface Question { text: string; confirm: string; answer: (yes: boolean) => void }

class GameStore {
  state = $state.raw<GameState>(newGame(1));
  question = $state.raw<Question | null>(null);

  /** Demande de confirmation dans le jeu (les boîtes natives sont bloquées dans certaines pages intégrées). */
  ask(text: string, confirm = 'Confirmer'): Promise<boolean> {
    this.question?.answer(false);
    return new Promise(resolve => {
      this.question = { text, confirm, answer: yes => { this.question = null; resolve(yes); } };
    });
  }
}

export const game = new GameStore();
