// Fabrique une sauvegarde de démonstration en ère 2 (utile pour tester l'interface).
import { D } from '../src/core/decimal';
import { serialize } from '../src/core/save';
import { newGame } from '../src/core/state';
import type { GameState, ModuleId } from '../src/core/types';

const s = newGame(Date.now(), 42);
const layout: [number, ModuleId, number][] = [
  [0, 'solar', 30], [1, 'battery', 5], [2, 'solar', 30], [3, 'drill', 40], [4, 'refinery', 20],
  [5, 'quarters', 25], [6, 'lab', 20], [7, 'datacenter', 10], [8, 'recycler', 25], [9, 'fusion', 12],
  [10, 'hydro', 8], [13, 'deep_drill', 15], [14, 'smelter', 8], [15, 'quarters', 25], [16, 'quarters', 20],
];
const bays: GameState['grid']['bays'] = new Array(25).fill(null);
bays[12] = { module: 'command', level: 1, disabledUntil: 0 };
for (const [i, m, l] of layout) bays[i] = { module: m, level: l, disabledUntil: 0 };
const state: GameState = {
  ...s,
  grid: { size: 5, bays },
  research: ['forets_trempes', 'cellules_pv', 'filtres_o2', 'couchettes', 'raffinage', 'logistique', 'mise_en_veille', 'extension_1',
    'forage_profond', 'hydroponie', 'alliages', 'metallurgie', 'fusion', 'calcul', 'automatisation', 'extension_2', 'ere_station', 'stockage_energie'],
  resources: { ore: D(5e6), oxygen: D(2e5), research: D(4e4), metal: D(8e4), components: D(0) },
  stats: { ...s.stats, producedRun: { ...s.stats.producedRun, metal: D(2e6) }, produced: { ...s.stats.produced, metal: D(2e6), ore: D(1e8) } },
  objectiveIndex: 21,
  nextEventAt: 2,
};
process.stdout.write(serialize(state));
