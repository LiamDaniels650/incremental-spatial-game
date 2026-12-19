// Usage : npm run pacing -- <jours> [careful|reckless] [graine]
import { formatMoney } from '../src/core/format';
import { runBot, type BotStyle } from '../src/sim/bot';

const days = Number(process.argv[2] ?? 730);
const style = (process.argv[3] ?? 'careful') as BotStyle;
const seed = Number(process.argv[4] ?? 1);
const t0 = performance.now();
const r = runBot(days, style, seed);
const s = r.final;
console.log(`${style}, graine ${seed}, ${days} jours en ${Math.round(performance.now() - t0)} ms`);
console.log('jalons', r.milestones);
console.log(`étape ${s.stage}, trésorerie ${formatMoney(s.cash)}, boutiques ${s.shops.length}, employés ${s.staff.length}, prêts ${s.loans.map(l => l.id).join(', ') || 'aucun'}, faillite ${r.bankrupt}`);
console.log(`missions ${s.objectiveIndex}, succès ${s.achievements.length}, formations ${s.trainings.join(', ')}`);
for (const m of r.months) console.log(`${m.year}-${String(m.month).padStart(2, '0')}  ét.${m.stage} ${m.shops}b ${m.staff}p  CA ${formatMoney(m.revenue).padStart(13)}  résultat ${formatMoney(m.result).padStart(13)}  trésorerie ${formatMoney(m.cashEnd).padStart(13)}  ingr ${Math.round(m.ingredients)} sal ${Math.round(m.wages)} loyer ${Math.round(m.rent)} autres ${Math.round(m.other)}`);
