import type { SynergyDef } from './types';

const era2 = { kind: 'era' as const, era: 2 };
const refo = (count: number) => ({ kind: 'refoundations' as const, count });

export const SYNERGIES: SynergyDef[] = [
  { id: 's1', sources: ['battery'], targets: ['solar'], bonus: 0.25, unlock: era2, label: 'Batterie → Panneau solaire' },
  { id: 's2', sources: ['battery'], targets: ['fusion'], bonus: 0.25, unlock: era2, label: 'Batterie → Réacteur à fusion' },
  { id: 's3', sources: ['drill', 'deep_drill'], targets: ['refinery'], bonus: 0.2, unlock: era2, label: 'Foreuse → Raffinerie' },
  { id: 's4', sources: ['lab', 'datacenter'], targets: ['lab', 'datacenter'], bonus: 0.15, unlock: era2, label: 'Pôle de recherche' },
  { id: 's5', sources: ['hydro'], targets: ['quarters'], bonus: 0.2, unlock: era2, label: 'Serre → Quartiers' },
  { id: 's6', sources: ['recycler'], targets: ['hydro'], bonus: 0.2, unlock: era2, label: 'Recycleur → Serre' },
  { id: 's7', sources: ['garden'], targets: ['quarters', 'lab'], bonus: 0.15, unlock: era2, label: 'Jardin → Quartiers, Laboratoire' },
  { id: 's8', sources: ['refinery'], targets: ['assembler'], bonus: 0.2, unlock: era2, label: 'Raffinerie → Usine' },
  { id: 's9', sources: ['spaceport'], targets: ['assembler'], bonus: 0.2, unlock: era2, label: 'Spatioport → Usine' },
  { id: 's10', sources: ['drill', 'deep_drill'], targets: ['lab'], bonus: -0.15, unlock: era2, label: 'Vibrations (Foreuse → Laboratoire)' },
  { id: 's11', sources: ['fusion'], targets: ['quarters'], bonus: -0.1, unlock: era2, label: 'Radiations (Réacteur → Quartiers)' },
  { id: 's12', sources: ['recycler'], targets: ['ice'], bonus: 0.25, unlock: refo(1), label: 'Recycleur → Extracteur de glace' },
  { id: 's13', sources: ['drill'], targets: ['deep_drill'], bonus: 0.3, unlock: refo(2), label: 'Foreuse → Foreuse profonde' },
  { id: 's14', sources: ['command'], targets: ['datacenter'], bonus: 1, unlock: refo(5), label: 'Cœur de station' },
  { id: 's15', sources: ['deep_drill'], targets: ['geothermal'], bonus: 0.2, unlock: era2, label: 'Foreuse profonde → Puits géothermique' },
  { id: 's16', sources: ['fusion'], targets: ['smelter'], bonus: 0.2, unlock: era2, label: 'Réacteur → Haut fourneau' },
  { id: 's17', sources: ['observatory'], targets: ['lab', 'datacenter'], bonus: 0.2, unlock: era2, label: 'Observatoire → Recherche' },
  { id: 's18', sources: ['drone_bay'], targets: ['drill', 'deep_drill'], bonus: 0.15, unlock: era2, label: 'Drones → Foreuses' },
  { id: 's19', sources: ['hydro'], targets: ['cryo'], bonus: 0.25, unlock: era2, label: 'Serre → Laboratoire cryogénique' },
  { id: 's20', sources: ['smelter'], targets: ['quarters'], bonus: -0.15, unlock: era2, label: 'Chaleur (Haut fourneau → Quartiers)' },
  { id: 's21', sources: ['drone_bay'], targets: ['drone_bay'], bonus: 0.2, unlock: refo(6), label: 'Essaim' },
];
