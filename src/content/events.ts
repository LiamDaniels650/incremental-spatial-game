import type { EventDef, EventEffect } from './types';

const gain = (resource: 'ore' | 'oxygen' | 'research' | 'metal' | 'components', seconds: number): EventEffect => ({ kind: 'gain', resource, seconds });
const cost = (resource: 'ore' | 'oxygen' | 'research' | 'metal' | 'components', seconds: number): EventEffect => ({ kind: 'cost', resource, seconds });
const mult = (target: Extract<EventEffect, { kind: 'mult' }>['target'], factor: number, duration: number, delay?: number): EventEffect =>
  delay ? { kind: 'mult', target, factor, duration, delay } : { kind: 'mult', target, factor, duration };
const chance = (p: number, then: EventEffect[], otherwise: EventEffect[]): EventEffect => ({ kind: 'chance', p, then, else: otherwise });

export const EVENTS: EventDef[] = [
  { id: 'tempete_solaire', title: 'Tempête solaire', text: 'Une éruption solaire approche. Les panneaux vont être bombardés de particules.',
    condition: { owns: 'solar' }, weight: 1, choices: [
      { label: 'Replier les panneaux', effects: [mult('solar', 0, 60)] },
      { label: 'Laisser déployés', effects: [chance(0.5, [mult('solar', 3, 120)], [mult('solar', 0.5, 300)])] },
      { label: 'Activer le bouclier', requires: 'shield', effects: [mult('solar', 2, 120)] },
    ] },
  { id: 'meteorites', title: 'Pluie de météorites', text: 'Un essaim de petits météorites croise l’orbite de la station.',
    condition: {}, weight: 1, choices: [
      { label: 'Abriter l’équipage', effects: [mult('all', 0.5, 60)] },
      { label: 'Récupérer les débris', effects: [gain('ore', 300), chance(0.3, [{ kind: 'disableBay', duration: 180 }], [])] },
      { label: 'Bouclier au maximum', requires: 'shield', effects: [gain('ore', 120)] },
    ] },
  { id: 'cargo', title: 'Cargo de passage', text: 'Un cargo marchand propose ses services avant de repartir.',
    condition: {}, weight: 1, choices: [
      { label: 'Minerai contre métal', effects: [cost('ore', 120), gain('metal', 240)] },
      { label: 'Acheter des données', effects: [cost('metal', 300), gain('research', 600)] },
      { label: 'Ignorer', effects: [] },
    ] },
  { id: 'panne_recycleur', title: 'Panne de recycleur', text: 'Un filtre s’est encrassé. L’air devient lourd.',
    condition: { owns: 'recycler' }, weight: 1, choices: [
      { label: 'Réparer', effects: [cost('metal', 60)] },
      { label: 'Ignorer', effects: [mult('recycler', 0.6, 300)] },
    ] },
  { id: 'filon', title: 'Découverte géologique', text: 'Les sondes détectent un filon exceptionnel juste sous la station.',
    condition: {}, weight: 1, choices: [
      { label: 'Forer', effects: [mult(['drill', 'deep_drill'], 3, 180)] },
      { label: 'Analyser', effects: [gain('research', 300)] },
    ] },
  { id: 'signal', title: 'Signal inconnu', text: 'Une transmission répétitive provient des confins du système.',
    condition: {}, weight: 1, choices: [
      { label: 'Décoder', effects: [gain('research', 600)] },
      { label: 'Ignorer', effects: [] },
    ] },
  { id: 'epuisement', title: 'Équipage épuisé', text: 'Des semaines de travail sans relâche pèsent sur l’équipage.',
    condition: {}, weight: 1, choices: [
      { label: 'Jour de repos', effects: [mult('all', 0.7, 120), mult('all', 1.5, 300, 120)] },
      { label: 'Continuer', effects: [mult('crew', 0.8, 300)] },
    ] },
  { id: 'fuite_energie', title: 'Fuite d’énergie', text: 'Un court-circuit fait fuir l’énergie du réseau.',
    condition: {}, weight: 1, choices: [
      { label: 'Délester', effects: [mult('energyUse', 0.7, 180), mult('all', 0.8, 180)] },
      { label: 'Réparer', effects: [cost('metal', 90)] },
    ] },
  { id: 'comete', title: 'Comète proche', text: 'Une comète glacée passe à portée des bras robotiques.',
    condition: {}, weight: 1, choices: [
      { label: 'Capturer de la glace', effects: [gain('oxygen', 600)] },
      { label: 'Observer', effects: [gain('research', 200)] },
    ] },
  { id: 'inspection', title: 'Inspection de routine', text: 'Un inspecteur de l’agence spatiale arrive pour un audit.',
    condition: {}, weight: 1, choices: [
      { label: 'Coopérer', effects: [gain('research', 120), mult('all', 1.1, 600)] },
      { label: 'Écourter', effects: [gain('ore', 60)] },
    ] },
  { id: 'surcharge', title: 'Surcharge du réacteur', text: 'La température du plasma grimpe dangereusement.',
    condition: { owns: 'fusion' }, weight: 1, choices: [
      { label: 'Purger', effects: [mult('fusion', 0, 60)] },
      { label: 'Pousser', effects: [mult('fusion', 3, 120), chance(0.25, [{ kind: 'disableBay', module: 'fusion', duration: 300 }], [])] },
    ] },
  { id: 'anomalie', title: 'Anomalie spatiale', text: 'Une distorsion inexpliquée de l’espace-temps apparaît près de la station.',
    condition: { refoundations: 3 }, weight: 0.1, choices: [
      { label: 'Étudier', effects: [mult(['lab', 'datacenter', 'observatory', 'cryo'], 5, 300)] },
      { label: 'Exploiter', effects: [{ kind: 'plans', amount: 1 }] },
    ] },
  { id: 'contrebandiers', title: 'Contrebandiers', text: 'Un vaisseau sans immatriculation propose une marchandise douteuse.',
    condition: {}, weight: 1, choices: [
      { label: 'Acheter des composants', effects: [cost('metal', 300), gain('components', 300)] },
      { label: 'Les chasser', effects: [gain('metal', 60)] },
      { label: 'Ignorer', effects: [] },
    ] },
  { id: 'epidemie', title: 'Fièvre spatiale', text: 'Plusieurs membres d’équipage sont fiévreux.',
    condition: {}, weight: 1, choices: [
      { label: 'Quarantaine', effects: [mult('crew', 0.5, 120)] },
      { label: 'Laisser courir', effects: [chance(0.5, [], [mult('all', 0.6, 300)])] },
    ] },
  { id: 'fete', title: 'Anniversaire de la station', text: 'La station fête un nouvel anniversaire de service.',
    condition: {}, weight: 1, choices: [
      { label: 'Organiser une fête', effects: [cost('oxygen', 120), mult('all', 1.3, 600)] },
      { label: 'Continuer le travail', effects: [gain('ore', 120)] },
    ] },
  { id: 'drones_deregles', title: 'Drones déréglés', text: 'Les drones ignorent leurs ordres et forment des motifs étranges.',
    condition: { owns: 'drone_bay' }, weight: 1, choices: [
      { label: 'Reprogrammer', effects: [cost('components', 60)] },
      { label: 'Laisser faire', effects: [chance(0.5, [mult('drone_bay', 3, 180)], [{ kind: 'disableBay', module: 'drone_bay', duration: 300 }])] },
    ] },
  { id: 'eruption', title: 'Éruption cryovolcanique', text: 'Un geyser de glace et de chaleur jaillit près des puits.',
    condition: { owns: 'geothermal' }, weight: 1, choices: [
      { label: 'Capter l’énergie', effects: [mult('geothermal', 4, 120)] },
      { label: 'Récolter la glace', effects: [gain('oxygen', 120)] },
    ] },
  { id: 'epave', title: 'Épave dérivante', text: 'Une vieille épave dérive à portée de remorquage.',
    condition: {}, weight: 1, choices: [
      { label: 'Récupérer la coque', effects: [gain('metal', 400)] },
      { label: 'Fouiller les archives', effects: [gain('research', 400)] },
      { label: 'Démonter l’électronique', effects: [gain('components', 60)] },
    ] },
  { id: 'alignement', title: 'Alignement planétaire', text: 'Les planètes du système s’alignent : un spectacle rare.',
    condition: { owns: 'observatory' }, weight: 1, choices: [
      { label: 'Observer', effects: [mult(['lab', 'datacenter', 'observatory', 'cryo'], 3, 300)] },
      { label: 'Calibrer les panneaux', effects: [mult('solar', 2, 300)] },
    ] },
  { id: 'greve', title: 'Revendications de l’équipage', text: 'L’équipage réclame une prime de risque.',
    condition: {}, weight: 1, choices: [
      { label: 'Accorder une prime', effects: [cost('metal', 180), mult('all', 1.2, 600)] },
      { label: 'Refuser', effects: [mult('crew', 0.7, 300)] },
    ] },
  { id: 'convoi', title: 'Convoi marchand', text: 'Un immense convoi de commerce fait halte à la station.',
    condition: { refoundations: 8 }, weight: 0.3, choices: [
      { label: 'Grand échange', effects: [cost('ore', 600), gain('components', 600)] },
      { label: 'Investir', effects: [cost('metal', 600), gain('research', 1200)] },
    ] },
];
