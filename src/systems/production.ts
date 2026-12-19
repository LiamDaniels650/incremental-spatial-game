import { MODULES } from '../content/modules';
import type { Output } from '../content/types';
import { Decimal, D, ZERO } from '../core/decimal';
import { RESOURCE_IDS, type GameState, type ResourceId } from '../core/types';
import { effectFactor, globalMultiplier, localMultiplier } from './modifiers';

export const OXYGEN_PER_CREW = 0.1;

export interface BayOutput { index: number; output: Partial<Record<Output, Decimal>>; input: Partial<Record<ResourceId | 'energy', Decimal>>; factor: number }
export interface Rates {
  perSecond: Record<ResourceId, Decimal>;
  gross: Record<ResourceId, Decimal>;
  energyProduced: Decimal; energyConsumed: Decimal;
  crewCapacity: Decimal; crewNeeded: Decimal;
  energyEff: number; crewEff: number; oxygenEff: number;
  bays: BayOutput[];
}

function zeroes(): Record<ResourceId, Decimal> {
  return Object.fromEntries(RESOURCE_IDS.map(r => [r, ZERO])) as Record<ResourceId, Decimal>;
}

function ratio(a: Decimal, b: Decimal): number {
  if (b.lte(0)) return 1;
  return Math.min(1, a.div(b).toNumber());
}

const ratesCache = new WeakMap<GameState, Rates>();

export function computeRates(s: GameState): Rates {
  const cached = ratesCache.get(s);
  if (cached) return cached;
  const rates = computeRatesUncached(s);
  ratesCache.set(s, rates);
  return rates;
}

function computeRatesUncached(s: GameState): Rates {
  const global = globalMultiplier(s);
  const energyUse = effectFactor(s, 'energyUse');
  const crewFactor = effectFactor(s, 'crew');
  const extraCrew = s.prestige.upgrades.equipage_aguerri ? 2 : 0;

  let energyProduced = ZERO, energyConsumed = ZERO, crewCapacity = ZERO, crewNeeded = ZERO;
  const locals: number[] = [];
  s.grid.bays.forEach((bay, i) => {
    locals[i] = 0;
    if (!bay) return;
    const def = MODULES[bay.module];
    const local = localMultiplier(s, i);
    locals[i] = local;
    if (local === 0) return;
    if (def.produces.energy) energyProduced = energyProduced.add(global.mul(def.produces.energy * bay.level * local));
    if (def.produces.crew) crewCapacity = crewCapacity.add((def.produces.crew + (bay.module === 'quarters' ? extraCrew : 0)) * bay.level * local * crewFactor);
    if (def.consumes.energy) energyConsumed = energyConsumed.add(def.consumes.energy * bay.level * energyUse);
    if (def.crew) crewNeeded = crewNeeded.add(def.crew * bay.level);
  });

  const energyEff = ratio(energyProduced, energyConsumed);
  const crewEff = ratio(crewCapacity, crewNeeded);
  const crewWorking = Decimal.min(crewNeeded, crewCapacity);
  const oxygenUse = crewWorking.mul(OXYGEN_PER_CREW);

  const bayFactor = (i: number, oxygenEff: number) => {
    const def = MODULES[s.grid.bays[i]!.module];
    let f = locals[i];
    if (def.consumes.energy) f *= energyEff;
    if (def.crew) f *= crewEff;
    if (!def.oxygenImmune) f *= oxygenEff;
    return f;
  };

  // production d'oxygène (modules insensibles au manque d'oxygène) pour décider de l'efficacité oxygène
  let oxygenProd = ZERO;
  s.grid.bays.forEach((bay, i) => {
    if (!bay || !locals[i]) return;
    const def = MODULES[bay.module];
    if (def.produces.oxygen && def.oxygenImmune) oxygenProd = oxygenProd.add(global.mul(def.produces.oxygen * bay.level * bayFactor(i, 1)));
  });
  const oxygenEff = s.resources.oxygen.lte(0) && oxygenProd.lt(oxygenUse) ? ratio(oxygenProd, oxygenUse) : 1;

  const gross = zeroes();
  const perSecond = zeroes();
  const bays: BayOutput[] = [];
  s.grid.bays.forEach((bay, i) => {
    if (!bay) return;
    const def = MODULES[bay.module];
    const f = locals[i] ? bayFactor(i, oxygenEff) : 0;
    const output: BayOutput['output'] = {}, input: BayOutput['input'] = {};
    for (const [k, v] of Object.entries(def.produces) as [Output, number][]) {
      if (k === 'crew') { output.crew = D((v + (bay.module === 'quarters' ? extraCrew : 0)) * bay.level * locals[i] * crewFactor); continue; }
      if (k === 'energy') { output.energy = global.mul(v * bay.level * locals[i]); continue; }
      const amount = global.mul(v * bay.level * f);
      output[k] = amount;
      gross[k] = gross[k].add(amount);
    }
    if (def.emergency && energyProduced.lte(0)) {
      for (const [k, v] of Object.entries(def.emergency) as [ResourceId, number][]) {
        const amount = D(v * bay.level);
        output[k] = (output[k] ?? ZERO).add(amount);
        gross[k] = gross[k].add(amount);
      }
    }
    for (const [k, v] of Object.entries(def.consumes) as [ResourceId | 'energy', number][]) {
      if (k === 'energy') { input.energy = D(v * bay.level * energyUse); continue; }
      // les consommateurs de ressources stockées consomment au rythme où ils produisent
      const amount = D(v * bay.level * (locals[i] ? f / locals[i] : 0));
      input[k] = amount;
      perSecond[k] = perSecond[k].sub(amount);
    }
    bays.push({ index: i, output, input, factor: f });
  });
  for (const r of RESOURCE_IDS) perSecond[r] = perSecond[r].add(gross[r]);
  perSecond.oxygen = perSecond.oxygen.sub(oxygenUse);

  return { perSecond, gross, energyProduced, energyConsumed, crewCapacity, crewNeeded, energyEff, crewEff, oxygenEff, bays };
}

export function applyProduction(s: GameState, dt: number, rates: Rates = computeRates(s)): GameState {
  if (dt <= 0) return s;
  // ratio de disponibilité par ressource stockée consommée
  const demand = zeroes();
  for (const b of rates.bays) for (const [k, v] of Object.entries(b.input) as [ResourceId | 'energy', Decimal][]) {
    if (k !== 'energy') demand[k] = demand[k].add(v.mul(dt));
  }
  const avail: Partial<Record<ResourceId, number>> = {};
  for (const r of RESOURCE_IDS) {
    if (demand[r].gt(0)) avail[r] = ratio(s.resources[r].add(rates.gross[r].mul(dt)), demand[r]);
  }

  const delta = zeroes();
  const producedNow = zeroes();
  for (const b of rates.bays) {
    let k = 1;
    for (const r of Object.keys(b.input) as (ResourceId | 'energy')[]) if (r !== 'energy') k = Math.min(k, avail[r] ?? 1);
    for (const [r, v] of Object.entries(b.output) as [Output, Decimal][]) {
      if (r === 'energy' || r === 'crew') continue;
      const amount = v.mul(dt * k);
      delta[r] = delta[r].add(amount);
      producedNow[r] = producedNow[r].add(amount);
    }
    for (const [r, v] of Object.entries(b.input) as [ResourceId | 'energy', Decimal][]) {
      if (r === 'energy') continue;
      delta[r] = delta[r].sub(v.mul(dt * k));
    }
  }
  delta.oxygen = delta.oxygen.sub(rates.crewNeeded.min(rates.crewCapacity).mul(OXYGEN_PER_CREW * dt));

  const resources = { ...s.resources };
  for (const r of RESOURCE_IDS) {
    const v = resources[r].add(delta[r]);
    resources[r] = v.lt(0) || Number.isNaN(v.mag) ? ZERO : v;
  }
  const produced = { ...s.stats.produced }, producedRun = { ...s.stats.producedRun };
  for (const r of RESOURCE_IDS) {
    if (producedNow[r].gt(0)) { produced[r] = produced[r].add(producedNow[r]); producedRun[r] = producedRun[r].add(producedNow[r]); }
  }
  const oxygenOut = s.stats.oxygenOutThisRun || resources.oxygen.lte(0);
  return { ...s, resources, stats: { ...s.stats, produced, producedRun, oxygenOutThisRun: oxygenOut } };
}
