import { exportSave, importSave, loadGame, saveGame, SAVE_KEY } from '../core/save';
import { newGame } from '../core/state';
import type { DayReport, GameState } from '../core/types';
import { ACHIEVEMENTS } from '../content/achievements';
import { OBJECTIVES } from '../content/objectives';
import { advanceUntil, resolveDay, type AdvanceTarget } from '../systems/day';
import { resolveEventSeeded } from '../systems/events';
import { newlyEarned } from '../systems/progress';
import type { TabId } from './labels';
import { safeStorage } from './storage';

export interface Question { text: string; confirm: string; answer: (yes: boolean) => void }
export interface Toast { id: number; text: string; tone: 'info' | 'good' | 'warn' }

class GameStore {
  state = $state.raw<GameState>(newGame(1));
  lastReport = $state.raw<DayReport | null>(null);
  reports = $state.raw<DayReport[]>([]);
  tab = $state<TabId>('jour');
  shopId = $state<string | null>(null);
  toasts = $state.raw<Toast[]>([]);
  question = $state.raw<Question | null>(null);
  busy = $state(false);
  private storage = safeStorage();
  private toastId = 0;

  start() {
    this.state = loadGame(this.storage, (Date.now() % 2147483647) | 0);
    this.lastReport = this.state.history[this.state.history.length - 1] ?? null;
  }

  persist() {
    if (!saveGame(this.storage, this.state)) this.toast('La sauvegarde a échoué : exportez votre partie depuis Options.', 'warn');
  }

  /** Applique une action pure ; renvoie false si elle n'a rien changé. */
  dispatch(fn: (s: GameState) => GameState, failText?: string): boolean {
    const next = fn(this.state);
    if (next === this.state) {
      if (failText) this.toast(failText, 'warn');
      return false;
    }
    this.state = next;
    this.persist();
    return true;
  }

  replace(s: GameState) {
    this.state = s;
    this.lastReport = s.history[s.history.length - 1] ?? null;
    this.reports = [];
    this.persist();
  }

  private afterDays(prev: GameState, reports: DayReport[]) {
    this.reports = reports;
    if (reports.length) this.lastReport = reports[reports.length - 1];
    for (const id of newlyEarned(prev, this.state)) {
      const a = ACHIEVEMENTS.find(x => x.id === id);
      if (a) this.toast(`Succès : ${a.name}`, 'good');
    }
    for (let i = prev.objectiveIndex; i < this.state.objectiveIndex && i < OBJECTIVES.length; i++) this.toast(`Mission accomplie : ${OBJECTIVES[i].text}`, 'good');
    const won = (this.state.flags.challengesWon ?? 0) - (prev.flags.challengesWon ?? 0);
    if (won > 0) this.toast('Défi du mois réussi !', 'good');
    for (const r of reports) for (const a of r.alerts) if (!a.blocking && a.kind !== 'event') this.toast(a.text, a.kind === 'order' ? 'info' : 'warn');
    this.persist();
  }

  nextDay() {
    if (this.state.event || this.busy) return;
    const prev = this.state;
    const r = resolveDay(prev);
    this.state = r.state;
    this.afterDays(prev, [r.report]);
  }

  advance(target: AdvanceTarget) {
    if (this.state.event || this.busy) return;
    const prev = this.state;
    const r = advanceUntil(prev, target);
    this.state = r.state;
    this.afterDays(prev, r.reports);
    if (r.stoppedBy && r.stoppedBy.kind !== 'event') this.toast(`Arrêt : ${r.stoppedBy.text}`, 'warn');
  }

  choose(choice: number) {
    this.dispatch(s => resolveEventSeeded(s, choice));
  }

  exportText(): string { return exportSave(this.state); }

  importText(text: string): boolean {
    const s = importSave(text);
    if (!s) return false;
    this.replace(s);
    return true;
  }

  newGame() {
    try { this.storage.removeItem(SAVE_KEY); } catch { /* ignoré */ }
    this.replace(newGame((Date.now() % 2147483647) | 0));
  }

  toast(text: string, tone: Toast['tone'] = 'info') {
    const t = { id: ++this.toastId, text, tone };
    this.toasts = [...this.toasts.slice(-4), t];
    setTimeout(() => { this.toasts = this.toasts.filter(x => x.id !== t.id); }, tone === 'good' ? 6000 : 4500);
  }

  /** Demande de confirmation dans le jeu (les boîtes natives sont bloquées dans certaines pages intégrées). */
  ask(text: string, confirm = 'Confirmer'): Promise<boolean> {
    this.question?.answer(false);
    return new Promise(resolve => {
      this.question = { text, confirm, answer: yes => { this.question = null; resolve(yes); } };
    });
  }
}

export const game = new GameStore();
