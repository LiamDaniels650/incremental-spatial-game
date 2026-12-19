// Fabrique une sauvegarde d'étape 3 pour les vérifications dans le navigateur.
// Usage : npx tsx scripts/make-test-save.ts [fichier]  (écrit le JSON de sauvegarde, par défaut sur la sortie standard)
import { writeFileSync } from 'node:fs';
import { nextRandom } from '../src/core/rng';
import { serialize } from '../src/core/save';
import { newGame } from '../src/core/state';
import type { GameState } from '../src/core/types';
import { setPlan } from '../src/systems/actions';
import { resolveDay } from '../src/systems/day';
import { openShop } from '../src/systems/stages';
import { generateCandidates, hire } from '../src/systems/staff';

function rngOf(seed: number) {
  let r = seed;
  return () => { const [v, n] = nextRandom(r); r = n; return v; };
}

let s: GameState = newGame(42);
s = { ...s, cash: 120000, stats: { ...s.stats, marketDays: 8 } };
s = openShop(s, 'tilleuls');
s = { ...s, stage: 3 };
s = openShop(s, 'centre');
const rand = rngOf(7);
for (let i = 0; i < 3; i++) {
  s = { ...s, candidates: generateCandidates(s, rand).map(c => ({ ...c, id: `${c.id}-${i}` })) };
  for (const c of s.candidates.slice(0, 2)) s = hire(s, c.id, s.shops[i % s.shops.length].id);
}
s = { ...s, candidates: generateCandidates(s, rand).map(c => ({ ...c, id: `${c.id}-x` })) };
for (const sh of s.shops) {
  s = setPlan(s, sh.id, 'baguette', 120);
  s = setPlan(s, sh.id, 'croissant', 60);
  s = setPlan(s, sh.id, 'campagne', 20);
}
const pantry = (qty: number) => [{ qty, expires: null, tier: 'standard' as const }];
s = { ...s, ingredients: Object.fromEntries((['farine', 'levure', 'beurre', 'sucre', 'oeufs', 'lait', 'chocolat', 'creme', 'fruits', 'amandes', 'garniture'] as const).map(i => [i, pantry(i === 'oeufs' ? 20000 : 5000)])) };
for (let d = 0; d < 35; d++) {
  if (s.event) s = { ...s, event: null };
  s = resolveDay(s).state;
}
s = { ...s, event: { id: 'raise_request', data: { employee: s.staff[0]?.id ?? '' } }, candidates: s.candidates.length ? s.candidates : generateCandidates(s, rand) };

const out = serialize(s);
const file = process.argv[2];
if (file) writeFileSync(file, out); else process.stdout.write(out);
