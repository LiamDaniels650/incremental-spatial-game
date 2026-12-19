import type { ProductId, TrainingId } from '../core/types';
import type { ProductDef, TrainingDef } from './types';

const croissantRecipe = { farine: 0.05, beurre: 0.025, sucre: 0.006, oeufs: 0.1, lait: 0.02, levure: 0.002 };

export const PRODUCTS: Record<ProductId, ProductDef> = {
  baguette: { id: 'baguette', name: 'Baguette', plural: 'baguettes', recipe: { farine: 0.25, levure: 0.005 }, minutes: 1.2, oven: 1, shelfLife: 1, refPrice: 1.2, craft: 'pain', unlock: {} },
  campagne: { id: 'campagne', name: 'Pain de campagne', plural: 'pains de campagne', recipe: { farine: 0.5, levure: 0.01 }, minutes: 2, oven: 2, shelfLife: 3, refPrice: 3.8, craft: 'pain', unlock: {} },
  croissant: { id: 'croissant', name: 'Croissant', plural: 'croissants', recipe: croissantRecipe, minutes: 2.5, oven: 0.5, shelfLife: 1, refPrice: 1.3, craft: 'patisserie', unlock: {} },
  cookie: { id: 'cookie', name: 'Cookie', plural: 'cookies', recipe: { farine: 0.04, beurre: 0.02, sucre: 0.02, chocolat: 0.015, oeufs: 0.1 }, minutes: 1.5, oven: 0.3, shelfLife: 4, refPrice: 2.2, craft: 'patisserie', unlock: {} },
  pain_choc: { id: 'pain_choc', name: 'Pain au chocolat', plural: 'pains au chocolat', recipe: { ...croissantRecipe, chocolat: 0.01 }, minutes: 2.5, oven: 0.5, shelfLife: 1, refPrice: 1.45, craft: 'patisserie', unlock: { training: 'viennoiseries' } },
  tarte: { id: 'tarte', name: 'Tarte aux fruits', plural: 'tartes aux fruits', recipe: { farine: 0.2, beurre: 0.1, sucre: 0.1, oeufs: 2, fruits: 0.4, creme: 0.1 }, minutes: 20, oven: 4, shelfLife: 2, refPrice: 19, craft: 'patisserie', unlock: { training: 'tartes' } },
  eclair: { id: 'eclair', name: 'Éclair', plural: 'éclairs', recipe: { farine: 0.03, beurre: 0.02, oeufs: 0.6, creme: 0.05, chocolat: 0.01, sucre: 0.01 }, minutes: 6, oven: 0.4, shelfLife: 1, refPrice: 3.3, craft: 'patisserie', unlock: { training: 'choux' } },
  sandwich: { id: 'sandwich', name: 'Sandwich', plural: 'sandwichs', recipe: { farine: 0.12, levure: 0.002, garniture: 1 }, minutes: 3, oven: 0.5, shelfLife: 1, refPrice: 4.8, craft: 'pain', unlock: { stage: 2 } },
  macarons: { id: 'macarons', name: 'Boîte de macarons', plural: 'boîtes de macarons', recipe: { amandes: 0.06, sucre: 0.08, oeufs: 0.5 }, minutes: 12, oven: 0.5, shelfLife: 5, refPrice: 9.5, craft: 'patisserie', unlock: { training: 'macarons' } },
  gateau: { id: 'gateau', name: 'Gâteau de fête', plural: 'gâteaux de fête', recipe: { farine: 0.3, beurre: 0.2, sucre: 0.3, oeufs: 5, creme: 0.4, chocolat: 0.1 }, minutes: 60, oven: 6, shelfLife: 2, refPrice: 38, craft: 'patisserie', unlock: { training: 'entremets' } },
  galette: { id: 'galette', name: 'Galette des rois', plural: 'galettes des rois', recipe: { farine: 0.2, beurre: 0.2, amandes: 0.15, sucre: 0.1, oeufs: 2 }, minutes: 25, oven: 3, shelfLife: 2, refPrice: 22, craft: 'patisserie', unlock: { training: 'galettes' }, onlyMonth: 1 },
  plateau: { id: 'plateau', name: 'Plateau d’entreprise', plural: 'plateaux d’entreprise', recipe: { farine: 0.5, beurre: 0.3, sucre: 0.1, oeufs: 2, chocolat: 0.1 }, minutes: 30, oven: 5, shelfLife: 1, refPrice: 32, craft: 'patisserie', unlock: { stage: 3 }, contractOnly: true },
};

export const PRODUCT_ORDER = Object.keys(PRODUCTS) as ProductId[];

export const TRAININGS: Record<TrainingId, TrainingDef> = {
  viennoiseries: { id: 'viennoiseries', name: 'Viennoiseries', price: 150, level: 1, product: 'pain_choc' },
  tartes: { id: 'tartes', name: 'Tartes', price: 300, level: 2, product: 'tarte' },
  choux: { id: 'choux', name: 'Pâte à choux', price: 400, level: 3, product: 'eclair' },
  galettes: { id: 'galettes', name: 'Galettes', price: 250, level: 2, product: 'galette' },
  macarons: { id: 'macarons', name: 'Macarons', price: 600, level: 3, product: 'macarons' },
  entremets: { id: 'entremets', name: 'Entremets', price: 900, level: 4, product: 'gateau' },
};
