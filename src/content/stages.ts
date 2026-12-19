import type { ChallengeTemplate, ContractTemplate } from './types';

export const CONTRACT_TEMPLATES: ContractTemplate[] = [
  { client: 'Hôtel Bellevue', product: 'croissant', perDay: 60 },
  { client: 'Café des Arts', product: 'cookie', perDay: 40 },
  { client: 'Cabinet Durand', product: 'plateau', perDay: 2 },
  { client: 'Lycée Victor-Hugo', product: 'pain_choc', perDay: 120, schoolOnly: true },
  { client: 'Brasserie du Port', product: 'baguette', perDay: 80 },
  { client: 'Résidence Les Glycines', product: 'campagne', perDay: 25 },
];

export const CHALLENGE_TEMPLATES: ChallengeTemplate[] = [
  { id: 'volume', minStage: 1 },
  { id: 'nouveau', minStage: 1 },
  { id: 'gaspi', minStage: 1 },
  { id: 'qualite', minStage: 1 },
  { id: 'clientele', minStage: 1 },
  { id: 'equipe', minStage: 2 },
  { id: 'marge', minStage: 1 },
  { id: 'ponctualite', minStage: 2 },
];

export const ORDER_RULES = { chance: 0.15, maxPending: 3, minLead: 2, maxLead: 6 };
export const EVENT_RULES = { chance: 0.12, minGap: 4 };
export const CUSTOMER_ORDER_QTY: Partial<Record<string, [number, number]>> = {
  tarte: [1, 4], gateau: [1, 3], macarons: [2, 10], eclair: [6, 24], galette: [1, 4], croissant: [20, 80], pain_choc: [20, 80],
};
