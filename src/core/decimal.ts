import Decimal from 'break_eternity.js';
import type { DecimalSource } from 'break_eternity.js';

export { Decimal };
export type { DecimalSource };

export function D(x: DecimalSource): Decimal {
  return new Decimal(x);
}

export const ZERO = new Decimal(0);
export const ONE = new Decimal(1);
