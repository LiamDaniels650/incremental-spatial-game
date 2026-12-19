import { serialize, deserialize, saveGame, loadGame, exportSave, importSave, SAVE_KEY, BACKUP_KEY } from '../src/core/save';
import { D } from '../src/core/decimal';
import { game } from './helpers/state';
import { memoryStorage } from './helpers/storage';

const CMD = { 4: ['command', 1] } as const;

test('aller-retour avec de très grands nombres', () => {
  const s = game({ bays: { ...CMD, 0: ['drill', 7] }, res: { ore: '1e500' }, research: ['raffinage'] });
  const back = deserialize(serialize(s))!;
  expect(back.resources.ore.eq(D('1e500'))).toBe(true);
  expect(back.grid).toEqual(s.grid);
  expect(back.research).toEqual(['raffinage']);
  expect(back.prestige.plans.eq(0)).toBe(true);
});

test('export / import', () => {
  const s = game({ res: { ore: 1234 } });
  const text = exportSave(s);
  expect(text).not.toContain('{');
  expect(importSave(text)!.resources.ore.toNumber()).toBe(1234);
  expect(importSave('n’importe quoi')).toBeNull();
});

test('sauvegarde absente → nouvelle partie', () => {
  const r = loadGame(memoryStorage(), 5000, 3);
  expect(r.offlineSeconds).toBe(0); expect(r.state.lastTick).toBe(5000); expect(r.state.seed).toBe(3);
});

test('sauvegarde corrompue → nouvelle partie + copie de secours', () => {
  const st = memoryStorage();
  st.setItem(SAVE_KEY, '{oops');
  const r = loadGame(st, 0, 1);
  expect(r.offlineSeconds).toBe(0);
  expect(r.state.resources.ore.toNumber()).toBe(30);
  expect(st.getItem(BACKUP_KEY)).toBe('{oops');
});

test('version future → nouvelle partie + copie de secours', () => {
  const st = memoryStorage();
  const raw = serialize({ ...game(), version: 99 });
  st.setItem(SAVE_KEY, raw);
  loadGame(st, 0, 1);
  expect(st.getItem(BACKUP_KEY)).toBe(raw);
});

test('structure invalide → nouvelle partie', () => {
  const st = memoryStorage();
  st.setItem(SAVE_KEY, JSON.stringify({ version: 1, resources: 'x' }));
  expect(loadGame(st, 0, 1).state.grid.size).toBe(3);
});

test('hors-ligne 100 s', () => {
  const st = memoryStorage();
  saveGame(st, { ...game({ bays: { ...CMD, 0: ['solar', 1], 1: ['drill', 1] }, res: { ore: 5 } }), lastTick: 1000 });
  const r = loadGame(st, 101000, 1);
  expect(r.offlineSeconds).toBeCloseTo(100);
  expect(r.state.resources.ore.toNumber()).toBeCloseTo(105);
  expect(r.state.lastTick).toBe(101000);
  expect(r.previous!.resources.ore.toNumber()).toBe(5);
});

test('plafond 8 h', () => {
  const st = memoryStorage();
  saveGame(st, { ...game(), lastTick: 0 });
  expect(loadGame(st, 24 * 3600 * 1000, 1).offlineSeconds).toBe(8 * 3600);
});

test('horloge qui recule', () => {
  const st = memoryStorage();
  saveGame(st, { ...game({ bays: { ...CMD, 0: ['solar', 1], 1: ['drill', 1] } }), lastTick: 50000 });
  const r = loadGame(st, 1000, 1);
  expect(r.offlineSeconds).toBe(0);
  expect(r.state.resources.ore.toNumber()).toBe(30);
});
