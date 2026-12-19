import { Decimal } from './decimal';
import { simulateOffline, offlineCapSeconds } from './offline';
import { CURRENT_VERSION, newGame } from './state';
import type { GameState } from './types';

export { CURRENT_VERSION };
export const SAVE_KEY = 'base-spatiale-save';
export const BACKUP_KEY = 'base-spatiale-save-backup';

/** MIGRATIONS[i] transforme une sauvegarde de version i+1 en version i+2. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const MIGRATIONS: ((raw: any) => any)[] = [];

export function serialize(s: GameState): string {
  return JSON.stringify(s, function (this: Record<string, unknown>, key, value) {
    const original = this[key];
    if (original instanceof Decimal) return 'D:' + original.toString();
    if (value === Infinity) return 'N:Infinity';
    return value;
  });
}

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function isValid(raw: unknown): raw is GameState {
  if (!isObject(raw)) return false;
  if (typeof raw.version !== 'number' || typeof raw.clock !== 'number' || typeof raw.lastTick !== 'number') return false;
  if (!isObject(raw.resources) || !isObject(raw.stats) || !isObject(raw.prestige)) return false;
  if (!isObject(raw.grid) || !Array.isArray((raw.grid as Record<string, unknown>).bays)) return false;
  if (!Array.isArray(raw.research) || !Array.isArray(raw.achievements) || !Array.isArray(raw.effects)) return false;
  return Object.values(raw.resources).every(v => v instanceof Decimal);
}

export function deserialize(text: string): GameState | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text, (_k, v) => {
      if (typeof v === 'string' && v.startsWith('D:')) return new Decimal(v.slice(2));
      if (v === 'N:Infinity') return Infinity;
      return v;
    });
  } catch {
    return null;
  }
  if (!isObject(raw) || typeof raw.version !== 'number' || raw.version > CURRENT_VERSION || raw.version < 1) return null;
  let migrated: unknown = raw;
  for (let v = raw.version; v < CURRENT_VERSION; v++) migrated = MIGRATIONS[v - 1](migrated);
  return isValid(migrated) ? migrated : null;
}

export function saveGame(storage: Storage, s: GameState): void {
  storage.setItem(SAVE_KEY, serialize(s));
}

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin);
}

function fromBase64(text: string): string | null {
  try {
    const bin = atob(text.trim());
    return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

export function exportSave(s: GameState): string {
  return toBase64(serialize(s));
}

export function importSave(text: string): GameState | null {
  const json = fromBase64(text);
  return json === null ? null : deserialize(json);
}

export function loadGame(storage: Storage, now: number, seed: number): { state: GameState; offlineSeconds: number; previous?: GameState } {
  const raw = storage.getItem(SAVE_KEY);
  if (raw === null) return { state: newGame(now, seed), offlineSeconds: 0 };
  const saved = deserialize(raw);
  if (!saved) {
    storage.setItem(BACKUP_KEY, raw);
    return { state: newGame(now, seed), offlineSeconds: 0 };
  }
  const elapsed = Math.min(Math.max(0, (now - saved.lastTick) / 1000), offlineCapSeconds(saved));
  const state = elapsed > 0 ? simulateOffline(saved, elapsed) : saved;
  return { state: { ...state, lastTick: now }, offlineSeconds: elapsed, previous: saved };
}
