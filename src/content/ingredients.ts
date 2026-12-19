import type { IngredientId, SupplierId } from '../core/types';
import type { IngredientDef, SupplierDef } from './types';

const i = (id: IngredientId, name: string, unit: string, price: number, perishable = false): IngredientDef => ({ id, name, unit, price, perishable });

export const INGREDIENTS: Record<IngredientId, IngredientDef> = {
  farine: i('farine', 'Farine', 'kg', 0.9),
  beurre: i('beurre', 'Beurre', 'kg', 7.5),
  sucre: i('sucre', 'Sucre', 'kg', 1.1),
  oeufs: i('oeufs', 'Œufs', 'pièce', 0.22),
  chocolat: i('chocolat', 'Chocolat', 'kg', 9),
  levure: i('levure', 'Levure', 'kg', 4),
  lait: i('lait', 'Lait', 'L', 0.95, true),
  creme: i('creme', 'Crème', 'L', 4, true),
  fruits: i('fruits', 'Fruits', 'kg', 4.5, true),
  amandes: i('amandes', 'Amandes', 'kg', 14),
  garniture: i('garniture', 'Garniture de sandwich', 'portion', 0.9),
};

const ALL = Object.keys(INGREDIENTS) as IngredientId[];

export const SUPPLIERS: Record<SupplierId, SupplierDef> = {
  supermarche: { id: 'supermarche', name: 'Supermarché du coin', tier: 'standard', priceFactor: 1.25, leadDays: 0, minimum: 0, ingredients: ALL, stage: 1, costsFounderHour: true },
  grossiste: { id: 'grossiste', name: 'Grossiste Métro-Pro', tier: 'standard', priceFactor: 1, leadDays: 2, minimum: 100, ingredients: ALL, stage: 1 },
  minoterie: { id: 'minoterie', name: 'Minoterie Lebrun', tier: 'bio', priceFactor: 1, prices: { farine: 1.6, levure: 6 }, leadDays: 3, minimum: 80, ingredients: ['farine', 'levure'], stage: 2 },
  cremerie: { id: 'cremerie', name: 'Crémerie des Prés', tier: 'premium', priceFactor: 1, prices: { beurre: 12, creme: 6, lait: 1.4 }, leadDays: 2, minimum: 60, ingredients: ['beurre', 'creme', 'lait'], stage: 2 },
  chocolatier: { id: 'chocolatier', name: 'Cacao Fin', tier: 'premium', priceFactor: 1, prices: { chocolat: 18, amandes: 20 }, leadDays: 4, minimum: 100, ingredients: ['chocolat', 'amandes'], stage: 2 },
};
