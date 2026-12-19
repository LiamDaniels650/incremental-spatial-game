import type { SegmentId } from '../core/types';
import type { SegmentDef } from './types';

export const SEGMENTS: Record<SegmentId, SegmentDef> = {
  habitants: {
    id: 'habitants', name: 'Habitants', slots: [0.5, 0.15, 0.15, 0.2], days: [1, 1, 1, 1, 1, 1.3, 1.2], alpha: 1, beta: 2, patience: 1.2,
    basket: [
      { product: 'baguette', p: 0.8, qty: 1.5 }, { product: 'campagne', p: 0.15, qty: 1 }, { product: 'croissant', p: 0.2, qty: 2 },
      { product: 'pain_choc', p: 0.15, qty: 2 }, { product: 'cookie', p: 0.05, qty: 1 }, { product: 'tarte', p: 0.02, qty: 1 },
      { product: 'eclair', p: 0.03, qty: 1 }, { product: 'galette', p: 0.1, qty: 1 },
    ],
    seasonal: { 7: 0.75, 8: 0.75, 12: 1.25 },
  },
  actifs: {
    id: 'actifs', name: 'Actifs pressés', slots: [0.3, 0.6, 0.05, 0.05], days: [1, 1, 1, 1, 1, 0.2, 0], alpha: 0.8, beta: 1.5, patience: 1,
    basket: [
      { product: 'sandwich', p: 0.6, qty: 1 }, { product: 'baguette', p: 0.2, qty: 1 }, { product: 'cookie', p: 0.3, qty: 1 },
      { product: 'croissant', p: 0.2, qty: 1 }, { product: 'pain_choc', p: 0.15, qty: 1 }, { product: 'eclair', p: 0.1, qty: 1 },
    ],
    seasonal: { 7: 0.8, 8: 0.8, 12: 1.25 },
  },
  familles: {
    id: 'familles', name: 'Familles', slots: [0.4, 0.1, 0.4, 0.1], days: [0.5, 0.5, 0.8, 0.5, 0.6, 1.6, 1.8], alpha: 1, beta: 1.8, patience: 1.2,
    basket: [
      { product: 'croissant', p: 0.5, qty: 4 }, { product: 'pain_choc', p: 0.4, qty: 3 }, { product: 'baguette', p: 0.5, qty: 2 },
      { product: 'cookie', p: 0.3, qty: 2 }, { product: 'tarte', p: 0.15, qty: 1 }, { product: 'eclair', p: 0.1, qty: 2 },
      { product: 'gateau', p: 0.03, qty: 1 }, { product: 'galette', p: 0.3, qty: 1 },
    ],
    seasonal: { 7: 0.9, 8: 0.9, 12: 1.25 },
  },
  gourmets: {
    id: 'gourmets', name: 'Gourmets', slots: [0.2, 0.2, 0.5, 0.1], days: [0.6, 0.8, 0.9, 0.9, 1, 1.4, 1.3], alpha: 2.2, beta: 0.8, patience: 1.5,
    basket: [
      { product: 'eclair', p: 0.5, qty: 2 }, { product: 'macarons', p: 0.3, qty: 1 }, { product: 'tarte', p: 0.2, qty: 1 },
      { product: 'croissant', p: 0.3, qty: 2 }, { product: 'campagne', p: 0.3, qty: 1 }, { product: 'gateau', p: 0.05, qty: 1 },
      { product: 'galette', p: 0.2, qty: 1 },
    ],
    seasonal: { 12: 1.25 },
  },
  etudiants: {
    id: 'etudiants', name: 'Étudiants', slots: [0.2, 0.5, 0.25, 0.05], days: [1, 1, 1, 1, 1, 0.4, 0.2], alpha: 0.6, beta: 2.6, patience: 1.2,
    basket: [
      { product: 'cookie', p: 0.5, qty: 2 }, { product: 'sandwich', p: 0.4, qty: 1 }, { product: 'pain_choc', p: 0.3, qty: 1 },
      { product: 'croissant', p: 0.2, qty: 1 },
    ],
    seasonal: { 7: 0.2, 8: 0.2, 9: 1.2, 12: 1.25 },
  },
};

export const SEGMENT_ORDER = Object.keys(SEGMENTS) as SegmentId[];
