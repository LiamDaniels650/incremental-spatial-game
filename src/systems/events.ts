import { EVENTS } from '../content/events';
import { MODULES } from '../content/modules';
import type { EventDef, EventEffect } from '../content/types';
import { Decimal } from '../core/decimal';
import { formatDuration, formatNumber } from '../core/format';
import { nextRandom } from '../core/rng';
import type { Effect, GameState, ModuleId, ResourceId } from '../core/types';
import { canAfford, pay } from './grid';
import { computeRates } from './production';
import { eventRateMultiplier } from './research';
import { era } from './unlocks';

export const EVENT_LIFETIME = 120;
const RESOURCE_NAMES: Record<ResourceId, string> = { ore: 'minerai', oxygen: 'oxygène', research: 'données', metal: 'métal', components: 'composants' };

const BY_ID = new Map(EVENTS.map(e => [e.id, e]));
export function eventDef(id: string): EventDef | undefined {
  return BY_ID.get(id);
}

function random(s: GameState): [number, GameState] {
  const [v, seed] = nextRandom(s.seed);
  return [v, { ...s, seed }];
}

function owns(s: GameState, id: ModuleId): boolean {
  return s.grid.bays.some(b => b?.module === id);
}

function levelsOf(s: GameState, id: ModuleId): number {
  return s.grid.bays.reduce((n, b) => n + (b?.module === id && b.disabledUntil <= s.clock ? b.level : 0), 0);
}

export function eligibleEvents(s: GameState): EventDef[] {
  return EVENTS.filter(e =>
    (!e.condition.owns || owns(s, e.condition.owns)) &&
    (e.condition.refoundations === undefined || s.prestige.refoundations >= e.condition.refoundations));
}

function scheduleNext(s: GameState): GameState {
  const [v, next] = random(s);
  const interval = (240 + v * 240) / eventRateMultiplier(s);
  return { ...next, nextEventAt: next.clock + interval };
}

export function tickEvents(s: GameState, _dt: number): GameState {
  if (era(s) < 2) return s;
  if (s.event) {
    if (s.clock >= s.event.expiresAt) return scheduleNext({ ...s, event: null });
    return s;
  }
  if (s.clock < s.nextEventAt) return s;
  const pool = eligibleEvents(s);
  if (pool.length === 0) return s;
  let next = s;
  let r: number;
  [r, next] = random(next);
  const total = pool.reduce((a, e) => a + e.weight, 0);
  let pick = pool[pool.length - 1];
  let acc = 0;
  for (const e of pool) { acc += e.weight; if (r * total < acc) { pick = e; break; } }
  let m: number, d: number;
  [m, next] = random(next);
  [d, next] = random(next);
  return { ...next, event: { id: pick.id, magnitude: 0.8 + m * 0.7, durationScale: 0.75 + d * 0.5, expiresAt: next.clock + EVENT_LIFETIME } };
}

export function shieldReduction(s: GameState): number {
  return Math.min(0.75, 0.15 * levelsOf(s, 'shield'));
}

export function eventAmount(s: GameState, resource: ResourceId, seconds: number, kind: 'gain' | 'cost'): Decimal {
  const magnitude = s.event?.magnitude ?? 1;
  const perSecond = computeRates(s).gross[resource];
  let amount = Decimal.max(10, perSecond.mul(seconds)).mul(magnitude);
  if (kind === 'gain') amount = amount.mul(1 + 0.2 * levelsOf(s, 'spaceport'));
  else if (s.prestige.upgrades.negociateurs) amount = amount.mul(0.7);
  return amount;
}

function choiceOf(s: GameState, index: number) {
  if (!s.event) return null;
  return eventDef(s.event.id)?.choices[index] ?? null;
}

export function choiceAvailable(s: GameState, index: number): boolean {
  const choice = choiceOf(s, index);
  if (!choice) return false;
  if (choice.requires && !owns(s, choice.requires)) return false;
  for (const e of choice.effects) {
    if (e.kind === 'cost' && !canAfford(s, { [e.resource]: eventAmount(s, e.resource, e.seconds, 'cost') })) return false;
  }
  return true;
}

function chanceP(s: GameState, p: number): number {
  return Math.min(1, p + (s.prestige.upgrades.bonne_etoile ? 0.15 : 0));
}

function applyEffects(s: GameState, effects: EventEffect[]): GameState {
  let next = s;
  const ds = s.event?.durationScale ?? 1;
  const shield = shieldReduction(s);
  for (const e of effects) {
    switch (e.kind) {
      case 'gain': {
        const amount = eventAmount(s, e.resource, e.seconds, 'gain');
        next = { ...next, resources: { ...next.resources, [e.resource]: next.resources[e.resource].add(amount) } };
        break;
      }
      case 'cost':
        next = pay(next, { [e.resource]: eventAmount(s, e.resource, e.seconds, 'cost') });
        break;
      case 'mult': {
        const factor = e.factor < 1 ? 1 - (1 - e.factor) * (1 - shield) : e.factor;
        const start = next.clock + (e.delay ?? 0) * ds;
        const end = start + e.duration * ds;
        const targets = Array.isArray(e.target) ? e.target : [e.target];
        const added: Effect[] = targets.map(t => (e.delay ? { target: t, factor, startsAt: start, endsAt: end } : { target: t, factor, endsAt: end }));
        next = { ...next, effects: [...next.effects, ...added] };
        break;
      }
      case 'disableBay': {
        const candidates = next.grid.bays
          .map((b, i) => [b, i] as const)
          .filter(([b]) => b && !MODULES[b.module].fixed && (!e.module || b.module === e.module));
        if (candidates.length === 0) break;
        let v: number;
        [v, next] = random(next);
        const [bay, index] = candidates[Math.floor(v * candidates.length)];
        const bays = next.grid.bays.slice();
        bays[index] = { ...bay!, disabledUntil: next.clock + e.duration * ds * (1 - shield) };
        next = { ...next, grid: { ...next.grid, bays } };
        break;
      }
      case 'chance': {
        let v: number;
        [v, next] = random(next);
        next = applyEffects(next, v < chanceP(s, e.p) ? e.then : e.else);
        break;
      }
      case 'plans':
        next = { ...next, prestige: { ...next.prestige, plans: next.prestige.plans.add(e.amount), plansEver: next.prestige.plansEver.add(e.amount) } };
        break;
    }
  }
  return next;
}

export function resolveEvent(s: GameState, index: number): GameState {
  if (!s.event || s.clock >= s.event.expiresAt || !choiceAvailable(s, index)) return s;
  const choice = choiceOf(s, index)!;
  let next = applyEffects(s, choice.effects);
  next = { ...next, event: null, stats: { ...next.stats, eventsResolved: next.stats.eventsResolved + 1 } };
  return scheduleNext(next);
}

function targetName(t: Extract<EventEffect, { kind: 'mult' }>['target']): string {
  const list = Array.isArray(t) ? t : [t];
  return list.map(x => x === 'all' ? 'Toute la production' : x === 'energyUse' ? 'Consommation d’énergie' : x === 'crew' ? 'Équipage disponible'
    : MODULES[x as ModuleId].name).join(', ');
}

function describeEffects(s: GameState, effects: EventEffect[]): string[] {
  const ds = s.event?.durationScale ?? 1;
  const shield = shieldReduction(s);
  const lines: string[] = [];
  for (const e of effects) {
    switch (e.kind) {
      case 'gain': lines.push(`+${formatNumber(eventAmount(s, e.resource, e.seconds, 'gain'))} ${RESOURCE_NAMES[e.resource]}`); break;
      case 'cost': lines.push(`−${formatNumber(eventAmount(s, e.resource, e.seconds, 'cost'))} ${RESOURCE_NAMES[e.resource]}`); break;
      case 'mult': {
        const factor = e.factor < 1 ? 1 - (1 - e.factor) * (1 - shield) : e.factor;
        const when = e.delay ? `, après ${formatDuration(e.delay * ds)}` : '';
        lines.push(`${targetName(e.target)} ×${Number(factor.toFixed(2))} pendant ${formatDuration(e.duration * ds)}${when}`);
        break;
      }
      case 'disableBay':
        lines.push(`${e.module ? MODULES[e.module].name : 'Un module au hasard'} hors service ${formatDuration(e.duration * ds * (1 - shield))}`);
        break;
      case 'chance': {
        const p = Math.round(chanceP(s, e.p) * 100);
        const yes = describeEffects(s, e.then).join(', ') || 'aucun effet';
        const no = describeEffects(s, e.else).join(', ') || 'aucun effet';
        lines.push(`${p} % : ${yes} ; sinon : ${no}`);
        break;
      }
      case 'plans': lines.push(`+${e.amount} plan${e.amount > 1 ? 's' : ''}`); break;
    }
  }
  return lines;
}

export function describeChoice(s: GameState, index: number): string[] {
  const choice = choiceOf(s, index);
  if (!choice) return [];
  const lines = describeEffects(s, choice.effects);
  if (choice.requires && !owns(s, choice.requires)) lines.push(`Nécessite : ${MODULES[choice.requires].name}`);
  return lines.length ? lines : ['Aucun effet'];
}

