// Sauvegardes : JSON versionné, copie de secours, export/import en base64.
import { CURRENT_VERSION, newGame } from './state';
import type { GameState } from './types';

export const SAVE_KEY = 'empire-save';
export const BACKUP_KEY = 'empire-save-backup';

/** Migrations : MIGRATIONS[v] transforme une sauvegarde de version v en version v + 1. */
export const MIGRATIONS: Record<number, (raw: Record<string, unknown>) => Record<string, unknown>> = {};

const INF = '__inf__';
const NEG_INF = '__-inf__';

export function serialize(s: GameState): string {
  return JSON.stringify(s, (_k, v) => (v === Infinity ? INF : v === -Infinity ? NEG_INF : v));
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

export function deserialize(text: string): GameState | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text, (_k, v) => (v === INF ? Infinity : v === NEG_INF ? -Infinity : v));
  } catch {
    return null;
  }
  if (!isObj(raw) || !isNum(raw.version) || raw.version < 1 || raw.version > CURRENT_VERSION) return null;
  let data = raw;
  for (let v = raw.version; v < CURRENT_VERSION; v++) {
    const m = MIGRATIONS[v];
    if (!m) return null;
    data = { ...m(data), version: v + 1 };
  }
  if (!isNum(data.day) || data.day < 0 || !isNum(data.cash) || !isNum(data.seed) || !isNum(data.rng)) return null;
  if (!isObj(data.founder) || !isObj((data.founder as Record<string, unknown>).skills)) return null;
  if (!Array.isArray(data.shops) || !Array.isArray(data.staff)) return null;
  // champs ajoutés plus tard : valeurs par défaut d'une nouvelle partie
  return { ...newGame(data.seed), ...data } as GameState;
}

export function saveGame(storage: Storage, s: GameState): boolean {
  try {
    storage.setItem(SAVE_KEY, serialize(s));
    return true;
  } catch {
    return false;
  }
}

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function fromBase64(text: string): string | null {
  try {
    const bin = atob(text.trim());
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

export const exportSave = (s: GameState) => toBase64(serialize(s));

export function importSave(text: string): GameState | null {
  if (!text || !text.trim()) return null;
  const json = fromBase64(text);
  return json === null ? null : deserialize(json);
}

/** Charge la partie ; absente → nouvelle partie ; illisible ou d'une version future → copie de secours puis nouvelle partie. */
export function loadGame(storage: Storage, seed: number): GameState {
  let text: string | null = null;
  try { text = storage.getItem(SAVE_KEY); } catch { /* stockage inaccessible */ }
  if (text === null) return newGame(seed);
  const s = deserialize(text);
  if (s) return s;
  try { storage.setItem(BACKUP_KEY, text); } catch { /* rien à faire */ }
  return newGame(seed);
}
