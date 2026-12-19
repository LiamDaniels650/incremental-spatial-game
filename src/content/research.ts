import type { ModuleId } from '../core/types';
import type { ResearchDef } from './types';

const mult = (target: ModuleId | 'all' | 'energy', factor: number) => ({ kind: 'mult' as const, target, factor });

export const RESEARCH: ResearchDef[] = [
  // Ère 1
  { id: 'forets_trempes', era: 1, name: 'Forets trempés', description: 'Foreuses ×2', cost: { research: 20 }, requires: [], effects: [mult('drill', 2)] },
  { id: 'cellules_pv', era: 1, name: 'Cellules photovoltaïques', description: 'Panneaux solaires ×2', cost: { research: 30 }, requires: [], effects: [mult('solar', 2)] },
  { id: 'filtres_o2', era: 1, name: 'Filtres améliorés', description: 'Recycleurs ×2', cost: { research: 40 }, requires: [], effects: [mult('recycler', 2)] },
  { id: 'couchettes', era: 1, name: 'Couchettes superposées', description: 'Capacité des quartiers ×1,5', cost: { research: 60 }, requires: [], effects: [mult('quarters', 1.5)] },
  { id: 'raffinage', era: 1, name: 'Raffinage', description: 'Débloque la Raffinerie', cost: { research: 100 }, requires: [], effects: [] },
  { id: 'logistique', era: 1, name: 'Logistique', description: 'Coût de tous les modules ×0,9', cost: { research: 150 }, requires: ['raffinage'], effects: [{ kind: 'costMult', factor: 0.9 }] },
  { id: 'mise_en_veille', era: 1, name: 'Mise en veille', description: 'Absence prise en compte jusqu’à 16 h', cost: { research: 200 }, requires: [], effects: [{ kind: 'offlineCap', hours: 16 }] },
  { id: 'extension_1', era: 1, name: 'Extension modulaire I', description: 'Grille 4×4', cost: { research: 250 }, requires: [], effects: [{ kind: 'gridSize', size: 4 }] },
  { id: 'forage_profond', era: 1, name: 'Forage profond', description: 'Débloque la Foreuse profonde', cost: { research: 400 }, requires: ['forets_trempes', 'raffinage'], effects: [] },
  { id: 'hydroponie', era: 1, name: 'Hydroponie', description: 'Débloque la Serre hydroponique', cost: { research: 500 }, requires: ['filtres_o2'], effects: [] },
  { id: 'geothermie', era: 1, name: 'Géothermie', description: 'Débloque le Puits géothermique', cost: { research: 600 }, requires: ['forage_profond'], effects: [] },
  { id: 'alliages', era: 1, name: 'Alliages', description: 'Raffineries ×2', cost: { research: 800 }, requires: ['raffinage'], effects: [mult('refinery', 2)] },
  { id: 'lampes_uv', era: 1, name: 'Lampes UV', description: 'Serres ×2', cost: { research: 900 }, requires: ['hydroponie'], effects: [mult('hydro', 2)] },
  { id: 'metallurgie', era: 1, name: 'Métallurgie', description: 'Débloque le Haut fourneau', cost: { research: 1200 }, requires: ['alliages'], effects: [] },
  { id: 'fusion', era: 1, name: 'Fusion contrôlée', description: 'Débloque le Réacteur à fusion', cost: { research: 1500 }, requires: ['cellules_pv', 'alliages'], effects: [] },
  { id: 'calcul', era: 1, name: 'Calcul distribué', description: 'Débloque le Centre de calcul', cost: { research: 2500 }, requires: ['alliages'], effects: [] },
  { id: 'forets_diamant', era: 1, name: 'Forets diamantés', description: 'Foreuses profondes ×2', cost: { research: 3000 }, requires: ['forage_profond'], effects: [mult('deep_drill', 2)] },
  { id: 'automatisation', era: 1, name: 'Automatisation', description: 'Toute la production ×1,5', cost: { research: 5000 }, requires: ['calcul'], effects: [mult('all', 1.5)] },
  { id: 'fusion_avancee', era: 1, name: 'Fusion avancée', description: 'Réacteurs à fusion ×2', cost: { research: 6000 }, requires: ['fusion'], effects: [mult('fusion', 2)] },
  { id: 'extension_2', era: 1, name: 'Extension modulaire II', description: 'Grille 5×5', cost: { research: 8000 }, requires: ['extension_1', 'automatisation'], effects: [{ kind: 'gridSize', size: 5 }] },
  { id: 'ere_station', era: 1, name: 'Plans de la station', description: 'Débloque l’ère 2 : synergies, événements, refondation', cost: { research: 20000, metal: 50000 }, requires: ['automatisation', 'extension_2'], effects: [{ kind: 'era', era: 2 }] },
  // Ère 2
  { id: 'stockage_energie', era: 2, name: 'Stockage d’énergie', description: 'Débloque la Batterie', cost: { research: 30000 }, requires: ['ere_station'], effects: [] },
  { id: 'astronomie', era: 2, name: 'Astronomie', description: 'Débloque l’Observatoire', cost: { research: 40000 }, requires: ['ere_station'], effects: [] },
  { id: 'electronique', era: 2, name: 'Électronique', description: 'Débloque l’Usine de composants', cost: { research: 50000 }, requires: ['ere_station'], effects: [] },
  { id: 'protocoles_crise', era: 2, name: 'Protocoles de crise', description: 'Événements 1,25× plus fréquents', cost: { research: 60000 }, requires: ['ere_station'], effects: [{ kind: 'eventRate', factor: 1.25 }] },
  { id: 'capteurs', era: 2, name: 'Capteurs longue portée', description: 'Événements 1,5× plus fréquents ; débloque le Spatioport', cost: { research: 80000 }, requires: ['electronique'], effects: [{ kind: 'eventRate', factor: 1.5 }] },
  { id: 'deflecteurs', era: 2, name: 'Déflecteurs', description: 'Débloque le Bouclier déflecteur', cost: { research: 120000 }, requires: ['electronique'], effects: [] },
  { id: 'bien_etre', era: 2, name: 'Bien-être', description: 'Débloque le Jardin de détente', cost: { research: 150000 }, requires: ['ere_station'], effects: [] },
  { id: 'drones', era: 2, name: 'Drones autonomes', description: 'Débloque la Baie de drones', cost: { research: 200000, components: 300 }, requires: ['electronique'], effects: [] },
  { id: 'extension_3', era: 2, name: 'Extension modulaire III', description: 'Grille 6×6', cost: { research: 300000, components: 500 }, requires: ['extension_2', 'electronique'], effects: [{ kind: 'gridSize', size: 6 }] },
  { id: 'cryogenie', era: 2, name: 'Cryogénie', description: 'Débloque le Laboratoire cryogénique', cost: { research: 400000, components: 500 }, requires: ['bien_etre', 'electronique'], effects: [] },
  { id: 'hibernation', era: 2, name: 'Hibernation', description: 'Absence prise en compte jusqu’à 48 h', cost: { research: 500000 }, requires: ['mise_en_veille', 'ere_station'], effects: [{ kind: 'offlineCap', hours: 48 }] },
  { id: 'supraconducteurs', era: 2, name: 'Supraconducteurs', description: 'Toute la production d’énergie ×2', cost: { research: 1e6, components: 2000 }, requires: ['electronique'], effects: [mult('energy', 2)] },
  { id: 'nanomateriaux', era: 2, name: 'Nanomatériaux', description: 'Toute la production ×1,5', cost: { research: 2e6, components: 5000 }, requires: ['supraconducteurs'], effects: [mult('all', 1.5)] },
  { id: 'extension_4', era: 2, name: 'Extension modulaire IV', description: 'Grille 7×7', cost: { research: 3e6, components: 10000 }, requires: ['extension_3'], effects: [{ kind: 'gridSize', size: 7 }] },
  { id: 'ingenierie_quantique', era: 2, name: 'Ingénierie quantique', description: 'Toute la production ×2', cost: { research: 1e7, components: 50000 }, requires: ['supraconducteurs', 'extension_4'], effects: [mult('all', 2)] },
];
