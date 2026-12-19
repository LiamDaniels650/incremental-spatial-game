import type { Decimal } from '../core/decimal';
import { formatNumber } from '../core/format';
import type { Cost, ResourceId } from '../core/types';

export const RESOURCES: Record<ResourceId, { name: string; icon: string }> = {
  ore: { name: 'Minerai', icon: '🪨' },
  oxygen: { name: 'Oxygène', icon: '💨' },
  research: { name: 'Données', icon: '💾' },
  metal: { name: 'Métal', icon: '🔩' },
  components: { name: 'Composants', icon: '🔌' },
};

export function formatCost(cost: Cost): string {
  const parts = (Object.entries(cost) as [ResourceId, Decimal][]).map(([r, v]) => `${formatNumber(v)} ${RESOURCES[r].name.toLowerCase()}`);
  return parts.length ? parts.join(', ') : 'gratuit';
}

export function formatRate(v: Decimal): string {
  if (v.abs().lt(0.05)) return '±0/s';
  return `${v.gte(0) ? '+' : '−'}${formatNumber(v.abs())}/s`;
}
