// Joueur automatique pour mesurer le rythme du jeu (équilibrage). Pas utilisé par l'interface.
import type Decimal from 'break_eternity.js';
import { BUILDABLE_ORDER, MODULES } from '../content/modules';
import { RESEARCH } from '../content/research';
import { UPGRADES } from '../content/upgrades';
import { OBJECTIVES } from '../content/objectives';
import { newGame } from '../core/state';
import { tick } from '../core/tick';
import { RESOURCE_IDS, type Cost, type GameState, type ModuleId, type ResourceId } from '../core/types';
import { build, canBuild, demolish, levelCost, upgrade, bulkCost, canAfford } from '../systems/grid';
import { computeRates } from '../systems/production';
import { buyResearch, canResearch, researchCost, researchStatus } from '../systems/research';
import { isModuleUnlocked } from '../systems/unlocks';
import { choiceAvailable, resolveEvent } from '../systems/events';
import { canRefound, plansGain, refound, buyUpgrade, canBuyUpgrade } from '../systems/refoundation';

const WEIGHTS: Record<ResourceId, number> = { ore: 1, oxygen: 0.3, research: 4, metal: 3, components: 3 };
type Need = 'energy' | 'crew' | 'oxygen';
const PROVIDERS: Record<Need, ModuleId[]> = {
  energy: ['solar', 'geothermal', 'fusion', 'wind', 'antimatter'],
  crew: ['quarters'],
  oxygen: ['recycler', 'hydro', 'ice'],
};

function costWeight(s: GameState, cost: Cost): number {
  let w = 0;
  for (const [r, v] of Object.entries(cost) as [ResourceId, { toNumber(): number }][]) {
    w += v.toNumber() / Math.max(1, s.resources[r].toNumber());
  }
  return Math.max(1e-6, w);
}

export function need(s: GameState): Need | null {
  const r = computeRates(s);
  const oxy = r.perSecond.oxygen.toNumber();
  if (oxy < 0 && s.resources.oxygen.toNumber() / -oxy < 900) return 'oxygen';
  // sans énergie, aucun recycleur ne tourne : l'énergie passe avant le confort en oxygène
  if (r.energyEff < 1) return 'energy';
  if (oxy < 0.5 && !s.grid.bays.some(b => b && PROVIDERS.oxygen.includes(b.module))) return 'oxygen';
  // garder une réserve d'oxygène qui grandit avec la station (certains modules en coûtent)
  const usage = r.crewNeeded.toNumber() * 0.1;
  if (s.resources.oxygen.toNumber() < Math.max(100, 300 * usage) && oxy < Math.max(1, usage * 0.2)) return 'oxygen';
  if (r.energyEff < 1 || r.energyProduced.sub(r.energyConsumed).toNumber() < 2) return 'energy';
  if (r.crewEff < 1 || r.crewCapacity.sub(r.crewNeeded).toNumber() < 2) return 'crew';
  return null;
}

/** Candidats : améliorer chaque baie d'un niveau, ou construire dans une baie libre. */
function candidates(s: GameState, ids: ModuleId[]): { next: GameState; index: number; cost: Cost }[] {
  const out: { next: GameState; index: number; cost: Cost }[] = [];
  s.grid.bays.forEach((b, i) => {
    if (!b || !ids.includes(b.module)) return;
    const cost = bulkCost(s, b.module, b.level, 1);
    if (canAfford(s, cost)) out.push({ next: upgrade(s, i, 1), index: i, cost });
  });
  for (const id of ids) {
    const i = s.grid.bays.findIndex((b, k) => b === null && canBuild(s, k, id));
    if (i >= 0) out.push({ next: build(s, i, id), index: i, cost: levelCost(s, id, 0) });
  }
  return out;
}

function gain(before: GameState, after: GameState, n: Need | null): number {
  const a = computeRates(before), b = computeRates(after);
  if (n === 'energy') return b.energyProduced.sub(a.energyProduced).toNumber();
  if (n === 'crew') return b.crewCapacity.sub(a.crewCapacity).toNumber();
  if (n === 'oxygen') return b.perSecond.oxygen.sub(a.perSecond.oxygen).toNumber();
  let v = 0;
  for (const r of RESOURCE_IDS) {
    const d = b.gross[r].sub(a.gross[r]).toNumber();
    v += WEIGHTS[r] * d / (1 + a.gross[r].toNumber());
  }
  return v;
}

/** Grille pleine et nouveau type de module de production disponible : remplacer le doublon le plus faible. */
function makeRoom(s: GameState): GameState | null {
  if (s.grid.bays.includes(null)) return null;
  const support = Object.values(PROVIDERS).flat();
  const present = new Set(s.grid.bays.map(b => b?.module));
  const missing = BUILDABLE_ORDER.find(id => !support.includes(id) && !present.has(id) && isModuleUnlocked(s, id)
    && Object.keys(MODULES[id].produces).some(k => k !== 'energy' && k !== 'crew'));
  if (!missing) return null;
  const counts = new Map<ModuleId, number>();
  s.grid.bays.forEach(b => b && counts.set(b.module, (counts.get(b.module) ?? 0) + 1));
  let weakest = -1;
  s.grid.bays.forEach((b, i) => {
    if (!b || MODULES[b.module].fixed || (counts.get(b.module) ?? 0) < 2) return;
    if (weakest < 0 || b.level < s.grid.bays[weakest]!.level) weakest = i;
  });
  if (weakest < 0) return null;
  const cleared = demolish(s, weakest);
  return canBuild(cleared, weakest, missing) ? build(cleared, weakest, missing) : null;
}

/** Suivre la mission « Construire … » en cours, comme le ferait un joueur. */
function followMission(s: GameState): GameState | null {
  const text = OBJECTIVES[s.objectiveIndex]?.text ?? '';
  if (!text.startsWith('Construire')) return null;
  const target = BUILDABLE_ORDER.filter(id => text.toLowerCase().includes(MODULES[id].name.toLowerCase()))
    .sort((a, b) => MODULES[b].name.length - MODULES[a].name.length)[0];
  if (!target || !isModuleUnlocked(s, target)) return null;
  const empty = s.grid.bays.findIndex((b, i) => b === null && canBuild(s, i, target));
  if (empty >= 0) return build(s, empty, target);
  if (s.grid.bays.includes(null) || !canAfford(s, levelCost(s, target, 0))) return null;
  let weakest = -1;
  s.grid.bays.forEach((b, i) => {
    if (!b || MODULES[b.module].fixed) return;
    if (weakest < 0 || b.level < s.grid.bays[weakest]!.level) weakest = i;
  });
  if (weakest < 0) return null;
  const cleared = demolish(s, weakest);
  return canBuild(cleared, weakest, target) ? build(cleared, weakest, target) : null;
}

export function bestAction(s: GameState): GameState | null {
  const mission = followMission(s);
  if (mission) return mission;
  const room = makeRoom(s);
  if (room) return room;
  const n = need(s);
  const ids = n ? PROVIDERS[n] : BUILDABLE_ORDER.filter(id => !Object.values(PROVIDERS).flat().includes(id));
  let best: GameState | null = null;
  let bestScore = 0;
  for (const c of candidates(s, ids)) {
    const score = gain(s, c.next, n) / costWeight(s, c.cost);
    if (score > bestScore) { bestScore = score; best = c.next; }
  }
  // grille pleine et besoin vital sans module pour y répondre : démolir le module le plus faible
  if (!best && n && !s.grid.bays.includes(null) && !s.grid.bays.some(b => b && ids.includes(b.module))) {
    let weakest = -1;
    s.grid.bays.forEach((b, i) => {
      if (!b || MODULES[b.module].fixed || ids.includes(b.module)) return;
      if (weakest < 0 || b.level < s.grid.bays[weakest]!.level) weakest = i;
    });
    if (weakest >= 0) return demolish(s, weakest);
  }
  return best;
}

function buyResearchGreedy(s: GameState): GameState {
  let next = s;
  for (;;) {
    const options = RESEARCH.filter(r => canResearch(next, r.id))
      .sort((a, b) => costWeight(next, researchCost(next, a.id)) - costWeight(next, researchCost(next, b.id)));
    if (!options.length) return next;
    next = buyResearch(next, options[0].id);
  }
}

/** Réserve : ne pas dépenser ce qu'il faut pour la prochaine recherche disponible la moins chère si elle est proche. */
function savingFor(s: GameState): { cost: Cost; strict: boolean } | null {
  const available = RESEARCH.filter(r => researchStatus(s, r.id) === 'available');
  if (!available.length) return null;
  // la mission en cours désigne une recherche : économiser pour elle, comme un joueur
  const text = OBJECTIVES[s.objectiveIndex]?.text ?? '';
  const target = text.startsWith('Acquérir') ? available.find(r => text.includes(r.name)) : undefined;
  if (target) return { cost: researchCost(s, target.id), strict: true };
  available.sort((a, b) => costWeight(s, researchCost(s, a.id)) - costWeight(s, researchCost(s, b.id)));
  const cost = researchCost(s, available[0].id);
  return costWeight(s, cost) < 3 ? { cost, strict: false } : null;
}

/** L'action entame-t-elle la réserve ? Stricte : ne touche à aucune ressource de l'objectif tant qu'il n'est pas payable. */
function spendsReserve(s: GameState, next: GameState, cost: Cost, strict: boolean): boolean {
  if (!strict) return !canAfford(next, cost) && canAfford(s, cost);
  return (Object.entries(cost) as [ResourceId, Decimal][]).some(([k, v]) =>
    next.resources[k].lt(s.resources[k]) && next.resources[k].lt(v));
}

export interface BotResult { milestones: Record<string, number>; final: GameState }

export function runBot(hours: number, opts: { refound?: boolean; step?: number } = {}): BotResult {
  const step = opts.step ?? 10;
  let s = newGame(0, 12345);
  const milestones: Record<string, number> = {};
  const mark = (k: string) => { if (milestones[k] === undefined) milestones[k] = s.stats.activeTime / 3600; };
  const end = hours * 3600;
  let lastObjective = s.objectiveIndex;
  while (s.stats.activeTime < end) {
    // événements : premier choix disponible
    if (s.event) {
      const i = [0, 1, 2].find(k => choiceAvailable(s, k));
      if (i !== undefined) s = resolveEvent(s, i);
    }
    s = buyResearchGreedy(s);
    const reserve = savingFor(s);
    for (let n = 0; n < 50; n++) {
      const next = bestAction(s);
      if (!next) break;
      // garder de quoi payer une recherche proche
      if (reserve && !need(s) && spendsReserve(s, next, reserve.cost, reserve.strict)) break;
      s = next;
    }
    if (opts.refound && canRefound(s) && plansGain(s).gte(Math.max(10, s.prestige.plansEver.toNumber()))) {
      s = refound(s, 0);
      mark(`refondation ${s.prestige.refoundations}`);
      for (;;) {
        const u = UPGRADES.filter(x => canBuyUpgrade(s, x.id)).sort((a, b) => a.cost(0) - b.cost(0))[0];
        if (!u) break;
        s = buyUpgrade(s, u.id);
      }
    }
    if (s.research.length > 0) mark('1re recherche');
    if (s.research.includes('ere_station')) mark('ère 2');
    for (let i = lastObjective; i < s.objectiveIndex; i++) mark(`mission ${i + 1} : ${OBJECTIVES[i].text}`);
    lastObjective = s.objectiveIndex;
    s = tick(s, step, { online: true });
  }
  return { milestones, final: s };
}

export function moduleSummary(s: GameState): string {
  return s.grid.bays.filter(Boolean).map(b => `${b!.module}:${b!.level}`).join(' ');
}

export type { ModuleId };
