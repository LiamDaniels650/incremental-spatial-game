// §14 — Événements du matin. Chaque choix est une fonction pure de l'état.
import { season } from '../core/calendar';
import { formatMoney } from '../core/format';
import type { GameState, RivalState } from '../core/types';
import { DISTRICTS, RIVALS } from './districts';
import { INGREDIENTS } from './ingredients';
import { PRODUCTS } from './products';
import type { EventDef } from './types';
import {
  addCash, addEffect, addReputation, giveProducts, intern, lastRevenue, mainShop, moraleAll, nextWeekday, orderIngredient, salaryAll, weekday,
} from './eventHelpers';

const none = () => '';
const pass = { label: 'Passer', detail: none, apply: (s: GameState) => s };

/** Qualité moyenne affichée (sur 10) du mois en cours, à défaut du mois précédent. */
function avgQuality(s: GameState): number {
  const m = s.monthDraft.qualityCount > 0 ? s.monthDraft : s.months[s.months.length - 1];
  if (!m || m.qualityCount === 0) return 5;
  return Math.min(10, (m.qualitySum / m.qualityCount) * 6);
}
const critique = (q: number) => (q >= 7 ? 10 : q < 5 ? -10 : 0);
const stockOf = (s: GameState, id: keyof typeof PRODUCTS) => (mainShop(s).stock[id] ?? []).reduce((a, l) => a + l.qty, 0);
const isMarketDay = (s: GameState) => s.stage === 1 && [2, 5].includes(weekday(s));
const bestEmployee = (s: GameState) => [...s.staff].filter(e => e.salary > 0 && e.leavingDay === null).sort((a, b) => b.level - a.level || b.xp - a.xp)[0];

export const EVENTS: EventDef[] = [
  {
    id: 'commande_mariage', title: 'Commande pour un mariage', stage: 1,
    text: 'Un couple veut quatre gâteaux pour leur mariage, à retirer dans cinq jours.',
    condition: s => s.recipes.includes('gateau') && !s.customerOrders.some(o => o.wedding),
    choices: [
      {
        label: 'Accepter', detail: () => `4 gâteaux dans 5 jours pour ${formatMoney(300)} (pénalité ${formatMoney(150)} et réputation −10 sinon)`,
        apply: s => ({ ...s, customerOrders: [...s.customerOrders, { id: `mariage-${s.day}`, client: 'Les mariés', product: 'gateau', qty: 4, due: s.day + 5, price: 75, penalty: 150, repLoss: 10, wedding: true }] }),
      },
      { label: 'Refuser', detail: none, apply: s => s },
    ],
  },
  {
    id: 'voisine', title: 'Votre voisine adore vos cookies', stage: 1,
    text: 'Elle en parle à tout le monde et passe vous dire bonjour.',
    condition: s => stockOf(s, 'cookie') >= 5,
    choices: [
      { label: 'Lui en offrir', detail: () => '−5 cookies, réputation +2', apply: s => addReputation(giveCookies(s), 2) },
      { label: 'La remercier', detail: none, apply: s => s },
    ],
  },
  {
    id: 'pluie_marche', title: 'Orage annoncé sur le marché', stage: 1, onlyStage1: true,
    text: 'La météo annonce un orage pour toute la matinée.',
    condition: isMarketDay,
    choices: [
      { label: 'Rester', detail: () => 'Visiteurs ×0,5 aujourd\u2019hui', apply: s => addEffect(s, { kind: 'visitors', value: 0.5, days: 1 }) },
      { label: 'Ne pas venir', detail: () => 'Jour de marché sauté, rien à payer', apply: s => addEffect(s, { kind: 'closedDay', value: 1, days: 1, shopId: 'marche' }) },
    ],
  },
  {
    id: 'farine_promo', title: 'Promotion du grossiste', stage: 1,
    text: 'Le grossiste brade sa farine cette semaine.',
    condition: s => s.cash >= 60,
    choices: [
      { label: 'Acheter 100 kg', detail: () => `${formatMoney(60)}, livrés dans 2 jours`, apply: s => orderIngredient(s, 'farine', 100, 0.6, 2) },
      pass,
    ],
  },
  {
    id: 'critique', title: 'Un critique gastronomique', stage: 2,
    text: 'Un critique du journal local s\u2019installe au comptoir.',
    choices: [
      { label: 'L\u2019accueillir comme les autres', detail: s => `Réputation ${signed(critique(avgQuality(s)))}`, apply: s => addReputation(s, critique(avgQuality(s))) },
      { label: 'Lui offrir la dégustation', detail: s => `${formatMoney(-40)}, réputation ${signed(critique(avgQuality(s) + 1))}`, apply: s => addReputation(addCash(s, -40), critique(avgQuality(s) + 1)) },
    ],
  },
  {
    id: 'hygiene', title: 'Inspection d\u2019hygiène', stage: 2,
    text: 'Deux inspecteurs se présentent à l\u2019ouverture.',
    choices: [{ label: 'Subir l\u2019inspection', detail: s => (hygieneFine(s) ? `Amende de ${formatMoney(500)}` : 'Tout est en ordre'), apply: s => addCash(s, -hygieneFine(s)) }],
  },
  {
    id: 'panne_four', title: 'Panne du four', stage: 2,
    text: 'Le four refuse de chauffer correctement ce matin.',
    choices: [
      { label: 'Réparation express', detail: () => formatMoney(-600), apply: s => addCash(s, -600) },
      { label: 'Attendre le technicien', detail: () => 'Four à 30 % pendant 3 jours', apply: s => addEffect(s, { kind: 'oven', value: 0.3, days: 3 }) },
    ],
  },
  {
    id: 'greve', title: 'Grève des transports', stage: 2,
    text: 'Bus et métros à l\u2019arrêt pour trois jours.',
    choices: [{ label: 'Subir', detail: () => 'Actifs ×0,5 pendant 3 jours', apply: s => addEffect(s, { kind: 'visitors', value: 0.5, days: 3, segment: 'actifs' }) }],
  },
  {
    id: 'canicule', title: 'Canicule', stage: 2,
    text: 'Il va faire plus de 35 °C toute la semaine.',
    condition: s => season(s.day) === 'ete',
    choices: [
      { label: 'Vendre des boissons fraîches', detail: () => `${formatMoney(-150)}, +4 € par client du midi pendant 5 jours`, apply: s => addEffect(addCash(s, -150), { kind: 'noonBonus', value: 4, days: 5 }) },
      { label: 'Ne rien faire', detail: none, apply: s => s },
    ],
  },
  {
    id: 'fete_quartier', title: 'Fête de quartier', stage: 2,
    text: 'Le comité organise une fête samedi prochain.',
    choices: [
      {
        label: 'Tenir un stand', detail: () => `${formatMoney(-200)}, visiteurs ×1,5 samedi, 4 h de plus pour vous`,
        apply: s => {
          const sat = nextWeekday(s, 5);
          return addEffect(addEffect(addCash(s, -200), { kind: 'visitors', value: 1.5, days: 1, from: sat, shopId: mainShop(s).id }), { kind: 'founderExtraHours', value: 4, days: 1, from: sat });
        },
      },
      pass,
    ],
  },
  {
    id: 'promo_concurrent', title: 'Un concurrent casse les prix', stage: 2,
    text: 'Affiches rouges en vitrine : −20 % sur tout chez le voisin.',
    choices: [
      { label: 'Suivre', detail: () => 'Vos prix ×0,9 pendant 14 jours', apply: s => addEffect(s, { kind: 'price', value: 0.9, days: 14 }) },
      { label: 'Faire une dégustation', detail: () => '−30 produits, réputation +3', apply: s => addReputation(giveProducts(s, 30), 3) },
      { label: 'Ignorer', detail: none, apply: s => s },
    ],
  },
  {
    id: 'nouveau_concurrent', title: 'Une chaîne ouvre près de chez vous', stage: 2,
    text: 'Pains & Co a signé le bail du local d\u2019en face.',
    condition: s => !s.rivals.some(r => r.id === 'pains_co' && r.district === mainShop(s).district && r.closedSince === null) && !DISTRICTS[mainShop(s).district].market,
    choices: [{ label: 'Subir', detail: () => 'Pains & Co s\u2019installe dans votre quartier', apply: s => addRival(s) }],
  },
  {
    id: 'travaux', title: 'Travaux dans la rue', stage: 2,
    text: 'La rue est éventrée pour deux semaines.',
    choices: [
      { label: 'Demander une indemnité', detail: () => `+${formatMoney(800)}, visiteurs ×0,7 pendant 14 jours`, apply: s => addEffect(addCash(s, 800), { kind: 'visitors', value: 0.7, days: 14, shopId: mainShop(s).id }) },
      { label: 'Ne rien faire', detail: () => 'Visiteurs ×0,7 pendant 14 jours', apply: s => addEffect(s, { kind: 'visitors', value: 0.7, days: 14, shopId: mainShop(s).id }) },
    ],
  },
  {
    id: 'vol', title: 'Vol dans la caisse', stage: 2,
    text: 'Il manque de l\u2019argent dans la caisse d\u2019hier soir.',
    condition: s => !s.flags.camera,
    choices: [
      { label: 'Porter plainte', detail: s => formatMoney(-lastRevenue(s) * 0.1), apply: s => addCash(s, -lastRevenue(s) * 0.1) },
      { label: 'Installer une caméra', detail: () => `${formatMoney(-400)}, plus de vol`, apply: s => ({ ...addCash(s, -400), flags: { ...s.flags, camera: 1 } }) },
    ],
  },
  {
    id: 'coupure', title: 'Coupure de courant', stage: 2,
    text: 'Le quartier est privé d\u2019électricité jusqu\u2019au soir.',
    choices: [
      { label: 'Fermer l\u2019après-midi', detail: () => 'Après-midi et soir fermés aujourd\u2019hui', apply: s => addEffect(s, { kind: 'closedSlots', value: 0b1100, days: 1, shopId: mainShop(s).id }) },
      { label: 'Louer un groupe électrogène', detail: () => formatMoney(-250), apply: s => addCash(s, -250) },
    ],
  },
  {
    id: 'tournage', title: 'Tournage d\u2019un film', stage: 2,
    text: 'Une équipe de cinéma veut votre boutique comme décor pour une journée.',
    choices: [
      { label: 'Accepter', detail: () => `+${formatMoney(1000)}, boutique fermée demain`, apply: s => addEffect(addCash(s, 1000), { kind: 'closedDay', value: 1, days: 1, from: s.day + 1, shopId: mainShop(s).id }) },
      { label: 'Refuser', detail: none, apply: s => s },
    ],
  },
  {
    id: 'avis_negatif', title: 'Un avis très négatif en ligne', stage: 2,
    text: '« Pain rassis et accueil glacial. » Une étoile.',
    choices: [
      { label: 'Répondre poliment', detail: () => 'Réputation −2', apply: s => addReputation(s, -2) },
      { label: 'Ignorer', detail: () => 'Réputation −6', apply: s => addReputation(s, -6) },
      { label: 'Répondre sèchement', detail: () => 'Réputation −12', apply: s => addReputation(s, -12) },
    ],
  },
  {
    id: 'stagiaire', title: 'Un stagiaire motivé', stage: 2,
    text: 'Un élève de lycée professionnel cherche un stage de deux mois.',
    choices: [
      { label: 'Le prendre 2 mois', detail: () => 'Un vendeur niveau 1, gratuit pendant 60 jours', apply: (s, rand) => intern(s, rand) },
      { label: 'Refuser', detail: none, apply: s => s },
    ],
  },
  {
    id: 'augmentation_generale', title: 'L\u2019équipe demande une augmentation', stage: 2,
    text: 'Vos employés se sont réunis et viennent vous voir ensemble.',
    condition: s => s.staff.filter(e => e.salary > 0).length >= 4,
    choices: [
      { label: 'Accorder 3 %', detail: () => 'Salaires ×1,03, moral +10', apply: s => moraleAll(salaryAll(s, 1.03), 10) },
      { label: 'Refuser', detail: () => 'Moral −15', apply: s => moraleAll(s, -15) },
      { label: 'Prime unique', detail: s => `${formatMoney(-150 * s.staff.length)}, moral +5`, apply: s => moraleAll(addCash(s, -150 * s.staff.length), 5) },
    ],
  },
  {
    id: 'flambee_farine', title: 'La farine flambe', stage: 2,
    text: 'Mauvaise récolte : le prix de la farine va grimper de 40 % pour deux mois.',
    choices: [
      { label: 'Subir', detail: () => 'Farine ×1,4 pendant 60 jours', apply: s => flourSurge(s) },
      {
        label: 'Acheter 500 kg maintenant', detail: () => `${formatMoney(-500 * INGREDIENTS.farine.price)} au prix actuel, livrés dans 2 jours`,
        apply: s => flourSurge(orderIngredient(s, 'farine', 500, INGREDIENTS.farine.price, 2)),
      },
    ],
  },
  {
    id: 'salon', title: 'Salon de la boulangerie', stage: 2,
    text: 'Le grand salon professionnel ouvre ses portes à Paris.',
    choices: [
      {
        label: 'Y aller', detail: () => `${formatMoney(-300)}, absent 2 jours, une formation à −50 %`,
        apply: s => ({ ...addEffect(addCash(s, -300), { kind: 'founderAbsent', value: 1, days: 2 }), flags: { ...s.flags, trainingDiscount: 1 } }),
      },
      pass,
    ],
  },
  {
    id: 'influenceur', title: 'Un influenceur veut venir', stage: 2,
    text: 'Il compte 80 000 abonnés et aime les vitrines photogéniques.',
    choices: [
      {
        label: 'Accepter', detail: () => '−20 produits offerts, gourmets et étudiants ×1,4 pendant 10 jours',
        apply: s => addEffect(addEffect(giveProducts(s, 20), { kind: 'visitors', value: 1.4, days: 10, segment: 'gourmets' }), { kind: 'visitors', value: 1.4, days: 10, segment: 'etudiants' }),
      },
      { label: 'Refuser', detail: none, apply: s => s },
    ],
  },
  {
    id: 'appel_offres', title: 'Appel d\u2019offres de la mairie', stage: 3,
    text: 'La mairie cherche un fournisseur de pain pour ses cantines.',
    condition: s => !s.contracts.some(c => c.client === 'Mairie'),
    choices: [
      {
        label: 'Répondre', detail: () => '60 % de chances : 200 baguettes par jour pendant 6 mois à 0,9 × référence',
        apply: (s, rand) => {
          if (rand() >= 0.6) return { ...s, flags: { ...s.flags, appelOffresPerdu: s.day } };
          const price = Math.round(PRODUCTS.baguette.refPrice * 0.9 * 100) / 100;
          return { ...s, contracts: [...s.contracts, { id: `mairie-${s.day}`, client: 'Mairie', product: 'baguette', perDay: 200, price, until: s.day + 182, penalty: 2 * 200 * price }] };
        },
      },
      pass,
    ],
  },
  {
    id: 'rachat_local', title: 'Le local voisin est à vendre', stage: 3,
    text: 'Le cordonnier d\u2019à côté prend sa retraite et vend ses murs.',
    condition: s => s.cash >= 40000,
    choices: [
      { label: 'Agrandir', detail: () => `${formatMoney(-40000)}, service ×1,5 dans cette boutique`, apply: s => enlarge(addCash(s, -40000)) },
      pass,
    ],
  },
  {
    id: 'debauchage', title: 'Un concurrent débauche votre meilleur employé', stage: 3,
    text: 'On lui propose plus ailleurs. Il hésite.',
    condition: s => bestEmployee(s) !== undefined,
    choices: [
      { label: 'Le retenir', detail: s => `Salaire +15 % (${bestEmployee(s)?.firstName})`, apply: s => mapBest(s, e => ({ ...e, salary: Math.round(e.salary * 115) / 100 })) },
      { label: 'Le laisser partir', detail: s => `${bestEmployee(s)?.firstName} part à la fin de la semaine`, apply: s => mapBest(s, e => ({ ...e, leavingDay: s.day + 7 })) },
    ],
  },
];

function signed(x: number) { return x > 0 ? `+${x}` : `${x}`; }
function giveCookies(s: GameState): GameState {
  const shop = mainShop(s);
  let left = 5;
  const lots = (shop.stock.cookie ?? []).map(l => { const t = Math.min(l.qty, left); left -= t; return { ...l, qty: l.qty - t }; }).filter(l => l.qty > 0);
  return { ...s, shops: s.shops.map(sh => (sh.id === shop.id ? { ...sh, stock: { ...sh.stock, cookie: lots } } : sh)) };
}
function hygieneFine(s: GameState): number {
  const cold = s.shops.some(sh => sh.equipment.froid === 'chambre_froide');
  const thrown = s.history[s.history.length - 1]?.byShop.reduce((a, b) => a + b.thrown, 0) ?? 0;
  return !cold && thrown > 3 ? 500 : 0;
}
function addRival(s: GameState): GameState {
  const def = RIVALS.pains_co;
  const district = mainShop(s).district;
  const r: RivalState = { id: 'pains_co', district, priceIndex: def.priceIndex, promoUntil: null, reputation: def.reputation, shareHistory: [], lowMonths: 0, closedSince: null };
  return { ...s, rivals: [...s.rivals.filter(x => !(x.id === 'pains_co' && x.district === district)), r] };
}
function flourSurge(s: GameState) { return addEffect(s, { kind: 'ingredientPrice', value: 1.4, days: 60, ingredient: 'farine' }); }
function enlarge(s: GameState): GameState {
  const id = mainShop(s).id;
  return { ...s, shops: s.shops.map(sh => (sh.id === id ? { ...sh, serviceBoost: sh.serviceBoost + 0.5 } : sh)) };
}
function mapBest(s: GameState, f: (e: GameState['staff'][number]) => GameState['staff'][number]): GameState {
  const best = bestEmployee(s);
  return best ? { ...s, staff: s.staff.map(e => (e.id === best.id ? f(e) : e)) } : s;
}

