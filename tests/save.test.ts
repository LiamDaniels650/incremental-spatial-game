import { BACKUP_KEY, SAVE_KEY, deserialize, exportSave, importSave, loadGame, saveGame, serialize } from '../src/core/save';
import { newGame } from '../src/core/state';
import { resolveDay } from '../src/systems/day';
import { resolveEvent } from '../src/systems/events';
import { setPlan } from '../src/systems/actions';
import type { GameState } from '../src/core/types';
import { memoryStorage } from './helpers/storage';

function played(days: number): GameState {
  let s = setPlan(newGame(3), 'marche', 'baguette', 40);
  for (let i = 0; i < days; i++) {
    if (s.event) s = resolveEvent(s, 0, () => 0.5);
    s = resolveDay(s).state;
  }
  return s;
}

test('aller-retour d\u2019une partie de 200 jours', () => {
  const s = played(200);
  expect(s.day).toBe(200);
  expect(deserialize(serialize(s))).toEqual(s);
});

test('export et import en texte', () => {
  const s = played(20);
  const text = exportSave(s);
  expect(text).toMatch(/^[A-Za-z0-9+/=]+$/);
  expect(importSave(text)).toEqual(s);
  expect(importSave('garbage')).toBeNull();
  expect(importSave('')).toBeNull();
});

test('sauvegarde puis chargement', () => {
  const st = memoryStorage();
  const s = played(10);
  saveGame(st, s);
  expect(loadGame(st, 9)).toEqual(s);
  expect(loadGame(memoryStorage(), 9).day).toBe(0);
});

test.each([
  ['texte corrompu', '{{{nope'],
  ['JSON tronqué', () => serialize(newGame(1)).slice(0, 200)],
  ['version future', () => serialize({ ...newGame(1), version: 2 })],
  ['sans boutiques', () => JSON.stringify({ ...newGame(1), shops: undefined })],
  ['trésorerie invalide', () => JSON.stringify({ ...newGame(1), cash: 'beaucoup' })],
])('%s : copie de secours et nouvelle partie', (_name, raw) => {
  const st = memoryStorage();
  const text = typeof raw === 'function' ? raw() : raw;
  st.setItem(SAVE_KEY, text);
  const s = loadGame(st, 5);
  expect(s.day).toBe(0);
  expect(s.seed).toBe(5);
  expect(st.getItem(BACKUP_KEY)).toBe(text);
});
