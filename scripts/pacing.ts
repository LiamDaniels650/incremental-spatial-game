import { runBot, moduleSummary } from '../src/sim/bot';
import { formatNumber } from '../src/core/format';

const hours = Number(process.argv[2] ?? 72);
const t0 = Date.now();
const { milestones, final } = runBot(hours, { refound: true });
const fmt = (h: number) => (h < 1 ? `${Math.round(h * 60)} min` : `${h.toFixed(1)} h`);
for (const [k, h] of Object.entries(milestones).sort((a, b) => a[1] - b[1])) console.log(fmt(h).padStart(9), ' ', k);
console.log('\nFin :', Object.entries(final.resources).map(([k, v]) => `${k} ${formatNumber(v)}`).join(', '));
console.log('Grille', final.grid.size, ':', moduleSummary(final));
console.log('Recherches', final.research.length, '| plans', formatNumber(final.prestige.plansEver), '| refondations', final.prestige.refoundations, '| événements', final.stats.eventsResolved);
console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s de calcul)`);
