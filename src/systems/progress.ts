import { ACHIEVEMENTS } from '../content/achievements';
import { OBJECTIVES } from '../content/objectives';
import type { ObjectiveDef } from '../content/types';
import type { GameState, ResourceId } from '../core/types';

export function currentObjective(s: GameState): ObjectiveDef | null {
  return OBJECTIVES[s.objectiveIndex] ?? null;
}

function giveReward(s: GameState, reward: ObjectiveDef['reward']): GameState {
  const resources = { ...s.resources };
  let prestige = s.prestige;
  for (const [k, v] of Object.entries(reward) as [ResourceId | 'plans', number][]) {
    if (k === 'plans') prestige = { ...prestige, plans: prestige.plans.add(v), plansEver: prestige.plansEver.add(v) };
    else resources[k] = resources[k].add(v);
  }
  return { ...s, resources, prestige };
}

export function checkProgress(s: GameState, ctx: { offlineSeconds: number } = { offlineSeconds: 0 }): GameState {
  let next = s;
  const objective = currentObjective(s);
  if (objective && objective.check(s)) {
    next = giveReward({ ...next, objectiveIndex: next.objectiveIndex + 1 }, objective.reward);
  }
  let earned: string[] | null = null;
  for (const a of ACHIEVEMENTS) {
    if (next.achievements.includes(a.id)) continue;
    if (a.check(next, ctx)) (earned ??= []).push(a.id);
  }
  if (earned) next = { ...next, achievements: [...next.achievements, ...earned] };
  return next;
}

/** Messages de notification pour ce qui a été obtenu entre deux états. */
export function newlyEarned(prev: GameState, next: GameState): string[] {
  const msgs: string[] = [];
  for (let i = prev.objectiveIndex; i < next.objectiveIndex; i++) {
    if (OBJECTIVES[i]) msgs.push(`Objectif accompli : ${OBJECTIVES[i].text}`);
  }
  for (const id of next.achievements) {
    if (prev.achievements.includes(id)) continue;
    const a = ACHIEVEMENTS.find(x => x.id === id);
    if (a) msgs.push(`Succès : ${a.name}`);
  }
  return msgs;
}
