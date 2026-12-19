import { MODULES } from '../content/modules';
import type { Decimal } from '../core/decimal';
import { simulateOffline } from '../core/offline';
import { loadGame, saveGame } from '../core/save';
import { newGame } from '../core/state';
import { tick } from '../core/tick';
import { RESOURCE_IDS, type GameState, type ModuleId, type ResourceId } from '../core/types';
import { computeRates, type Rates } from '../systems/production';
import { newlyEarned } from '../systems/progress';
import { era, isModuleUnlocked } from '../systems/unlocks';

export type Tab = 'base' | 'research' | 'journal' | 'refoundation' | 'options';
export interface Toast { id: number; text: string; tone: 'info' | 'success' | 'era' }

const TICK_MS = 100;
const SAVE_MS = 10_000;
const OFFLINE_THRESHOLD_S = 60;

function gainsBetween(prev: GameState, next: GameState): Partial<Record<ResourceId, Decimal>> {
  const gains: Partial<Record<ResourceId, Decimal>> = {};
  for (const r of RESOURCE_IDS) {
    const d = next.stats.produced[r].sub(prev.stats.produced[r]);
    if (d.gt(0)) gains[r] = d;
  }
  return gains;
}

/** localStorage s'il est accessible, sinon un stockage en mémoire (navigateur privé, page intégrée). */
function safeStorage(): Storage {
  try {
    const k = '__test__';
    localStorage.setItem(k, k);
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    const m = new Map<string, string>();
    return {
      get length() { return m.size; },
      clear: () => m.clear(),
      getItem: k => m.get(k) ?? null,
      key: i => [...m.keys()][i] ?? null,
      removeItem: k => { m.delete(k); },
      setItem: (k, v) => { m.set(k, String(v)); },
    };
  }
}

export interface Question { text: string; confirm: string; answer: (yes: boolean) => void }

const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

class GameStore {
  state = $state.raw<GameState>(newGame(Date.now(), 1));
  rates = $state.raw<Rates>(computeRates(this.state));
  offlineSeconds = $state(0);
  offlineGains = $state.raw<Partial<Record<ResourceId, Decimal>> | null>(null);
  toasts = $state<Toast[]>([]);
  selected = $state<number | null>(null);
  swapFrom = $state<number | null>(null);
  tab = $state<Tab>('base');
  question = $state.raw<Question | null>(null);
  private storage: Storage | null = null;

  private timer: ReturnType<typeof setInterval> | null = null;
  private lastSave = 0;
  private toastId = 0;

  private set(next: GameState, prev: GameState) {
    this.state = next;
    this.rates = computeRates(next);
    this.announce(prev, next);
  }

  /** Applique une action du moteur ; si elle échoue (même objet), rien ne change. */
  dispatch = (fn: (s: GameState) => GameState) => {
    const prev = this.state;
    const next = fn(prev);
    if (next !== prev) this.set(next, prev);
  };

  /** Remplace entièrement l'état (import, réinitialisation). */
  replace(next: GameState) {
    this.state = { ...next, lastTick: Date.now() };
    this.rates = computeRates(this.state);
    this.selected = null;
    this.swapFrom = null;
    this.persist();
  }

  toast(text: string, tone: Toast['tone'] = 'info') {
    const id = ++this.toastId;
    this.toasts = [...this.toasts, { id, text, tone }].slice(-5);
    setTimeout(() => { this.toasts = this.toasts.filter(t => t.id !== id); }, 6000);
  }

  private announce(prev: GameState, next: GameState) {
    for (const msg of newlyEarned(prev, next)) this.toast(msg, 'success');
    if (era(next) > era(prev)) this.toast(`Ère ${era(next)} atteinte : la Station`, 'era');
    for (const id of Object.keys(MODULES) as ModuleId[]) {
      if (isModuleUnlocked(next, id) && !isModuleUnlocked(prev, id)) this.toast(`Nouveau module disponible : ${MODULES[id].name}`);
    }
  }

  start() {
    if (this.timer) return;
    this.storage = safeStorage();
    const { state, offlineSeconds, previous } = loadGame(this.storage, Date.now(), randomSeed());
    this.state = state;
    this.rates = computeRates(state);
    this.lastSave = Date.now();
    if (offlineSeconds > OFFLINE_THRESHOLD_S && previous) {
      this.offlineSeconds = offlineSeconds;
      this.offlineGains = gainsBetween(previous, state);
    }
    this.timer = setInterval(() => this.step(), TICK_MS);
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('pagehide', this.persist);
  }

  /** Demande de confirmation dans le jeu (les boîtes natives sont bloquées dans certaines pages intégrées). */
  ask(text: string, confirm = 'Confirmer'): Promise<boolean> {
    this.question?.answer(false);
    return new Promise(resolve => {
      this.question = { text, confirm, answer: yes => { this.question = null; resolve(yes); } };
    });
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('pagehide', this.persist);
  }

  private onVisibility = () => {
    if (document.visibilityState === 'hidden') this.persist();
  };

  persist = () => {
    try { if (this.storage) saveGame(this.storage, this.state); } catch { /* stockage plein ou indisponible */ }
    this.lastSave = Date.now();
  };

  private step() {
    const now = Date.now();
    const prev = this.state;
    const dt = (now - prev.lastTick) / 1000;
    if (dt <= 0) { this.state = { ...prev, lastTick: now }; return; }
    let next: GameState;
    if (dt > OFFLINE_THRESHOLD_S) {
      next = simulateOffline(prev, dt);
      this.offlineSeconds = Math.min(dt, next.stats.offlineTime - prev.stats.offlineTime);
      this.offlineGains = gainsBetween(prev, next);
    } else {
      next = tick(prev, dt, { online: true });
    }
    this.set({ ...next, lastTick: now }, prev);
    if (now - this.lastSave > SAVE_MS) this.persist();
  }

  dismissOffline() {
    this.offlineSeconds = 0;
    this.offlineGains = null;
  }
}

export const game = new GameStore();
