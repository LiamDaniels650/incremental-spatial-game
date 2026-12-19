import { tickEvents, resolveEvent, choiceAvailable, describeChoice, eventAmount, shieldReduction, eligibleEvents } from '../src/systems/events';
import type { GameState } from '../src/core/types';
import { game } from './helpers/state';

const ERA2 = ['ere_station'];
const base = (extra: Parameters<typeof game>[0] = {}) =>
  ({ ...game({ bays: { 4: ['command', 1], 0: ['solar', 2], 1: ['drill', 2], 2: ['recycler', 1] }, research: ERA2, ...extra }), clock: 1000, nextEventAt: 1000 });
const withEvent = (s: GameState, id: string, magnitude = 1): GameState =>
  ({ ...s, event: { id, magnitude, durationScale: 1, expiresAt: s.clock + 120 } });

test('aucun événement en ère 1', () => {
  const s = { ...game(), clock: 1000, nextEventAt: 0 };
  expect(tickEvents(s, 1)).toBe(s);
});

test('apparition en ère 2, déterministe par graine', () => {
  const a = tickEvents(base(), 1), b = tickEvents(base(), 1);
  expect(a.event).not.toBeNull();
  expect(a.event).toEqual(b.event);
  expect(a.event!.expiresAt).toBe(1120);
  expect(a.event!.magnitude).toBeGreaterThanOrEqual(0.8); expect(a.event!.magnitude).toBeLessThanOrEqual(1.5);
  expect(a.event!.durationScale).toBeGreaterThanOrEqual(0.75); expect(a.event!.durationScale).toBeLessThanOrEqual(1.25);
  expect(a.seed).not.toBe(base().seed);
});

test('pas avant nextEventAt', () => {
  const s = { ...base(), nextEventAt: 2000 };
  expect(tickEvents(s, 1).event).toBeNull();
});

test('expiration sans effet, prochain événement planifié entre 4 et 8 min', () => {
  const s = withEvent(base(), 'signal');
  const s2 = tickEvents({ ...s, clock: 1121 }, 1);
  expect(s2.event).toBeNull();
  expect(s2.resources).toEqual(s.resources);
  expect(s2.nextEventAt - 1121).toBeGreaterThanOrEqual(240);
  expect(s2.nextEventAt - 1121).toBeLessThanOrEqual(480);
});

test('conditions : surcharge sans réacteur impossible ; anomalie après 3 refondations', () => {
  expect(eligibleEvents(base()).map(e => e.id)).not.toContain('surcharge');
  expect(eligibleEvents(base({ bays: { 0: ['fusion', 1] } })).map(e => e.id)).toContain('surcharge');
  expect(eligibleEvents(base()).map(e => e.id)).not.toContain('anomalie');
  expect(eligibleEvents(base({ refoundations: 3 })).map(e => e.id)).toContain('anomalie');
});

test('gain proportionnel à la production, minimum 10, bonus spatioport', () => {
  const s = withEvent(base(), 'comete');
  expect(eventAmount(s, 'oxygen', 600, 'gain').toNumber()).toBeCloseTo((1.5 + 0.5) * 600); // recycleur + air de secours du commandement
  expect(eventAmount(s, 'components', 60, 'gain').toNumber()).toBe(10);
  const port = withEvent(base({ bays: { 4: ['command', 1], 0: ['solar', 2], 1: ['drill', 2], 2: ['recycler', 1], 3: ['spaceport', 2] } }), 'comete');
  expect(eventAmount(port, 'components', 60, 'gain').toNumber()).toBeCloseTo(14);
  expect(eventAmount(withEvent(base({ upgrades: { negociateurs: 1 } }), 'cargo'), 'ore', 120, 'cost').toNumber()).toBeCloseTo(240 * 0.7);
});

test('résoudre : gain appliqué et compteur', () => {
  const s = withEvent(base(), 'signal');
  const s2 = resolveEvent(s, 0);
  expect(s2.event).toBeNull();
  expect(s2.stats.eventsResolved).toBe(1);
  expect(s2.resources.research.toNumber()).toBeCloseTo(10);
  expect(s2.nextEventAt).toBeGreaterThan(s.clock);
});

test('coût inabordable → choix indisponible', () => {
  const s = withEvent(base({ res: { metal: 0 } }), 'panne_recycleur');
  expect(choiceAvailable(s, 0)).toBe(false);
  expect(resolveEvent(s, 0)).toBe(s);
  expect(choiceAvailable(s, 1)).toBe(true);
});

test('choix à prérequis de module', () => {
  const s = withEvent(base(), 'tempete_solaire');
  expect(choiceAvailable(s, 2)).toBe(false);
});

test('multiplicateur temporaire et délai', () => {
  const s = resolveEvent(withEvent(base(), 'epuisement'), 0);
  expect(s.effects).toEqual([
    { target: 'all', factor: 0.7, endsAt: 1120 },
    { target: 'all', factor: 1.5, startsAt: 1120, endsAt: 1420 },
  ]);
});

test('cibles multiples', () => {
  const s = resolveEvent(withEvent(base(), 'filon'), 0);
  expect(s.effects.map(e => e.target).sort()).toEqual(['deep_drill', 'drill']);
});

test('chance déterministe et bonne étoile', () => {
  const s = withEvent(base(), 'tempete_solaire');
  expect(resolveEvent(s, 1).effects).toEqual(resolveEvent(s, 1).effects);
  // avec p = 1 garanti : on force via bonne_etoile sur epidemie (p 0.5 + 0.15) sur 200 graines
  let favorable = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const e = withEvent({ ...base({ upgrades: { bonne_etoile: 1 } }), seed }, 'epidemie');
    if (resolveEvent(e, 1).effects.length === 0) favorable++;
  }
  expect(favorable / 400).toBeGreaterThan(0.55);
  expect(favorable / 400).toBeLessThan(0.75);
});

test('bouclier atténue les effets négatifs', () => {
  const s = withEvent(base({ bays: { 4: ['command', 1], 0: ['solar', 2], 5: ['shield', 2] } }), 'meteorites');
  expect(shieldReduction(s)).toBeCloseTo(0.3);
  expect(resolveEvent(s, 0).effects[0].factor).toBeCloseTo(1 - 0.5 * 0.7);
  expect(shieldReduction(base({ bays: { 0: ['shield', 10] } }))).toBe(0.75);
});

test('désactivation d’une baie', () => {
  const s = withEvent(base({ bays: { 4: ['command', 1], 0: ['fusion', 2] } }), 'surcharge');
  // trouve une graine où la désactivation se produit
  let hit: GameState | null = null;
  for (let seed = 1; seed < 200 && !hit; seed++) {
    const r = resolveEvent({ ...s, seed }, 1);
    if (r.grid.bays[0]!.disabledUntil > 0) hit = r;
  }
  expect(hit!.grid.bays[0]!.disabledUntil).toBe(1300);
});

test('plans d’anomalie', () => {
  const s = resolveEvent(withEvent(base({ refoundations: 3 }), 'anomalie'), 1);
  expect(s.prestige.plans.toNumber()).toBe(1);
  expect(s.prestige.plansEver.toNumber()).toBe(1);
});

test('describeChoice lisible', () => {
  const s = withEvent(base(), 'cargo');
  expect(describeChoice(s, 0).join(' ')).toMatch(/minerai/);
  expect(describeChoice(withEvent(base(), 'tempete_solaire'), 1).join(' ')).toMatch(/50 %/);
});

test('résoudre sans événement → même objet', () => {
  const s = base();
  expect(resolveEvent(s, 0)).toBe(s);
});
