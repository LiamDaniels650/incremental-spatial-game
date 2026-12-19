// §11 — Marketing : bonus de score et achats d'actions.
import { roundCents } from '../core/format';
import type { DistrictId, GameState, MarketingId, SegmentId } from '../core/types';
import { MARKETING, MARKETING_EFFECT } from '../content/equipment';
import { giveProducts, addReputation } from '../content/eventHelpers';

const active = (s: GameState) => s.effects.filter(e => (e.from ?? -Infinity) <= s.day && s.day < e.until);

export function marketingBonus(s: GameState, district: DistrictId, segment: SegmentId): number {
  let b = active(s).filter(e => e.kind === 'marketing' && (!e.district || e.district === district) && (!e.segment || e.segment === segment)).reduce((a, e) => a + e.value, 0);
  if (s.marketing.panneau.some(id => s.shops.find(sh => sh.id === id)?.district === district)) b += MARKETING_EFFECT.panneau;
  if (s.marketing.reseaux && (segment === 'gourmets' || segment === 'etudiants')) b += MARKETING_EFFECT.reseaux;
  return b;
}

export function canBuyMarketing(s: GameState, id: MarketingId, shopId: string): boolean {
  const def = MARKETING[id];
  if (s.stage < def.stage || !s.shops.some(sh => sh.id === shopId)) return false;
  if (id === 'panneau' && s.marketing.panneau.includes(shopId)) return false;
  if (id === 'fidelite' && s.marketing.fidelite) return false;
  return true;
}

/** Achète (ou bascule, pour réseaux et panneau) une action marketing pour une boutique. */
export function buyMarketing(s: GameState, id: MarketingId, shopId: string): GameState {
  const shop = s.shops.find(sh => sh.id === shopId);
  if (!shop) return s;
  const pay = (x: GameState, amount: number): GameState => ({ ...x, cash: roundCents(x.cash - amount), monthDraft: { ...x.monthDraft, other: roundCents(x.monthDraft.other + amount) } });
  switch (id) {
    case 'flyers':
    case 'journal': {
      const e = MARKETING_EFFECT[id];
      return pay({ ...s, effects: [...s.effects, { kind: 'marketing', value: e.value, from: s.day, until: s.day + e.days, district: shop.district }] }, MARKETING[id].price);
    }
    case 'panneau':
      return s.marketing.panneau.includes(shopId)
        ? { ...s, marketing: { ...s.marketing, panneau: s.marketing.panneau.filter(x => x !== shopId) } }
        : pay({ ...s, marketing: { ...s.marketing, panneau: [...s.marketing.panneau, shopId] } }, MARKETING.panneau.price);
    case 'reseaux':
      return { ...s, marketing: { ...s.marketing, reseaux: !s.marketing.reseaux } };
    case 'degustation': {
      const main = { ...s, founder: { ...s.founder, shopId } };
      const given = giveProducts(main, MARKETING_EFFECT.degustationProducts);
      const rep = addReputation({ ...given, shops: given.shops.filter(sh => sh.id === shopId) }, MARKETING_EFFECT.degustationReputation).shops[0];
      return { ...given, founder: s.founder, shops: given.shops.map(sh => (sh.id === shopId ? rep : sh)) };
    }
    case 'fidelite':
      return pay({ ...s, marketing: { ...s.marketing, fidelite: true } }, MARKETING.fidelite.price);
  }
}
