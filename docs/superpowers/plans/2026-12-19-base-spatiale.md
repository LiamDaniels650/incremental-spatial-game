# Base spatiale incrémentale — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un jeu incrémental web (une page) de gestion de base spatiale : ressources, modules, contraintes énergie/oxygène/équipage, recherche, prestige par colonies, sauvegarde et progression hors-ligne.

**Architecture:** Un cœur de jeu pur (fonctions sans DOM, état sérialisable) dans `src/game/`, testé avec Vitest. Une couche UI DOM légère dans `src/ui/` qui lit l'état et appelle les actions du cœur. `src/main.ts` fait tourner la boucle (tick 10×/s), la sauvegarde auto et le chargement.

**Tech Stack:** TypeScript (strict), Vite, Vitest. Aucune autre dépendance runtime.

**Spec:** `docs/superpowers/specs/2026-12-19-base-spatiale-design.md`

## Global Constraints

- Aucune dépendance runtime ; dev-deps limitées à `typescript`, `vite`, `vitest`.
- Tout le texte affiché au joueur est en français.
- Le cœur (`src/game/*`) n'importe jamais le DOM ni `localStorage` (sauf `save.ts`, via un paramètre `Storage`).
- Les fonctions du cœur sont pures : elles renvoient un nouvel état, jamais de mutation de l'état reçu.
- Aucune ressource stockée ne devient négative ni `NaN`.
- Jouable sur mobile : mise en page en une colonne sous 700 px de large.

## Review Focus

1. Sauvegarde corrompue ou d'une autre version dans localStorage → nouvelle partie, pas de crash (test dans Task 5).
2. Horloge qui recule (temps écoulé négatif) au chargement → aucune progression hors-ligne, pas de ressources négatives (Task 5).
3. Achat sans ressources suffisantes ou sans équipage libre → état inchangé (Task 2).
4. Oxygène qui tombe à 0 avec consommation > production → stock reste ≥ 0, production ralentie au prorata (Task 3).
5. Très grands nombres (1e15, 1e300, Infinity) → affichage lisible, jamais « NaN » (Task 1).

---

## Valeurs de jeu (décidées ici, fixées pour l'implémentation)

**Ressources stockées** (`ResourceId`) : `ore` (minerai), `oxygen`, `research` (données de recherche), `credits`. L'**énergie** n'est pas stockée : c'est un bilan production/consommation par seconde.

**Modules** (`ModuleId`), coût = `baseCost × 1.15^nombrePossédé` (arrondi supérieur) :

| id | nom | coût de base | produit /s | consomme /s | débloqué |
|---|---|---|---|---|---|
| `drill` | Foreuse | ore 10 | ore 1 | énergie 1 | départ |
| `solar` | Panneau solaire | ore 15 | énergie 2 | — | départ |
| `recycler` | Recycleur d'O₂ | ore 25 | oxygen 1 | énergie 1 | départ |
| `quarters` | Quartiers d'équipage | ore 50 | équipage +2 | — | départ |
| `lab` | Laboratoire | ore 100, oxygen 20 | research 0.2 | énergie 2 | départ |
| `refinery` | Raffinerie | ore 500 | credits 1 | énergie 3, ore 5 | recherche `refinery_unlock` |

**Équipage** : `crew = 3 + 2 × quarters`. Chaque module hors `quarters` occupe 1 équipage ; on ne peut pas en construire si `modulesHorsQuarters ≥ crew`. Chaque membre d'équipage consomme 0.1 oxygen/s.

**Efficacité** :
- `energyEff = consommation === 0 ? 1 : min(1, productionÉnergie / consommationÉnergie)` ; multiplie la production des modules qui consomment de l'énergie.
- `oxygenEff` : si `oxygen` stock = 0 et production O₂ < consommation O₂ → `production / consommation`, sinon 1 ; multiplie **toute** la production (hors énergie et O₂ lui-même).
- La raffinerie ne tourne qu'au prorata du minerai disponible (le minerai ne devient jamais négatif).

**Recherche** (coût en `research`) :

| id | nom | coût | prérequis | effet |
|---|---|---|---|---|
| `improved_drills` | Forets améliorés | 50 | — | drill ×2 |
| `efficient_panels` | Panneaux efficaces | 50 | — | solar ×2 |
| `hydroponics` | Hydroponie | 150 | — | recycler ×2 |
| `refinery_unlock` | Raffinage | 100 | — | débloque `refinery` |
| `automation` | Automatisation | 300 | improved_drills, efficient_panels | toute production ×1.5 |
| `deep_core` | Forage profond | 1000 | automation | drill ×3 |

**Colonies (prestige)** : coût `credits ≥ 1000 × 5^prestigeLevel`. Lancer une colonie remet ressources, modules et recherches à zéro (ressources de départ : ore 20, oxygen 50), `prestigeLevel + 1`, bonus permanent `1 + 0.25 × prestigeLevel` sur toute production. Le joueur choisit la planète :

| id | nom | modificateurs |
|---|---|---|
| `terra_nova` | Terra Nova | aucun (planète de départ) |
| `ferros` | Ferros | ore ×2, énergie solaire ×0.5 |
| `helios` | Hélios | énergie solaire ×2, oxygen ×0.5 |
| `aqua` | Aqua | oxygen ×2, ore ×0.75 |

**Hors-ligne** : temps écoulé plafonné à 8 h, simulé par pas de 10 s.

---

## File Structure

- `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html` — projet
- `src/game/types.ts` — types `ResourceId`, `ModuleId`, `ResearchId`, `PlanetId`, `GameState`
- `src/game/data.ts` — tables MODULES, RESEARCH, PLANETS (valeurs ci-dessus)
- `src/game/state.ts` — `newGame()`
- `src/game/format.ts` — `formatNumber`
- `src/game/economy.ts` — coûts, équipage, achat de module
- `src/game/simulation.ts` — `computeRates`, `tick`
- `src/game/research.ts` — achat de recherche, multiplicateurs
- `src/game/colony.ts` — coût et lancement de colonie
- `src/game/save.ts` — sérialisation, chargement, hors-ligne
- `src/ui/render.ts`, `src/ui/style.css` — interface
- `src/main.ts` — boucle et câblage
- `tests/*.test.ts` — un fichier par module du cœur

---

### Task 1: Projet, types, données, formatage

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/game/types.ts`, `src/game/data.ts`, `src/game/state.ts`, `src/game/format.ts`
- Test: `tests/format.test.ts`, `tests/state.test.ts`

**Interfaces:**
- Produces:
  - `type ResourceId = 'ore' | 'oxygen' | 'research' | 'credits'`
  - `type ModuleId = 'drill' | 'solar' | 'recycler' | 'quarters' | 'lab' | 'refinery'`
  - `type ResearchId = 'improved_drills' | 'efficient_panels' | 'hydroponics' | 'refinery_unlock' | 'automation' | 'deep_core'`
  - `type PlanetId = 'terra_nova' | 'ferros' | 'helios' | 'aqua'`
  - `interface GameState { version: 1; resources: Record<ResourceId, number>; modules: Record<ModuleId, number>; research: ResearchId[]; planet: PlanetId; prestigeLevel: number; lastTick: number }`
  - `interface ModuleDef { id: ModuleId; name: string; baseCost: Partial<Record<ResourceId, number>>; produces: Partial<Record<ResourceId | 'energy' | 'crew', number>>; consumes: Partial<Record<ResourceId | 'energy', number>>; unlockedBy?: ResearchId }`
  - `interface ResearchDef { id: ResearchId; name: string; cost: number; requires: ResearchId[]; description: string }`
  - `interface PlanetDef { id: PlanetId; name: string; modifiers: Partial<Record<ResourceId | 'energy', number>> }`
  - `MODULES: Record<ModuleId, ModuleDef>`, `RESEARCH: Record<ResearchId, ResearchDef>`, `PLANETS: Record<PlanetId, PlanetDef>` (valeurs du tableau)
  - `newGame(now: number, planet?: PlanetId, prestigeLevel?: number): GameState` — ore 20, oxygen 50, le reste 0, aucun module, aucune recherche
  - `formatNumber(n: number): string`

- [ ] **Step 1:** `npm init -y`, installer `typescript vite vitest` en dev, scripts `"dev": "vite"`, `"build": "tsc --noEmit && vite build"`, `"test": "vitest run"`. `tsconfig` strict, `"module": "ESNext"`, `"moduleResolution": "bundler"`. `vite.config.ts` avec `base: './'`. `index.html` avec `<div id="app"></div>` et `<script type="module" src="/src/main.ts">` (main.ts vide pour l'instant). Ajouter `node_modules` et `dist` à `.gitignore`.

- [ ] **Step 2: Write the failing tests**

```ts
// tests/format.test.ts
import { formatNumber } from '../src/game/format';
test.each([
  [0, '0'], [5.25, '5.3'], [42.7, '42'], [999, '999'],
  [1500, '1.50K'], [2_340_000, '2.34M'], [1e9, '1.00B'], [1.5e12, '1.50T'],
  [1e15, '1.00e15'], [1e300, '1.00e300'],
])('formatNumber(%d) = %s', (n, s) => expect(formatNumber(n)).toBe(s));
test('non-finite', () => { expect(formatNumber(Infinity)).toBe('∞'); expect(formatNumber(NaN)).toBe('0'); });
test('negative', () => expect(formatNumber(-1500)).toBe('-1.50K'));

// tests/state.test.ts
import { newGame } from '../src/game/state';
test('newGame', () => {
  const s = newGame(1000);
  expect(s.resources).toEqual({ ore: 20, oxygen: 50, research: 0, credits: 0 });
  expect(Object.values(s.modules).every(n => n === 0)).toBe(true);
  expect(s.research).toEqual([]); expect(s.planet).toBe('terra_nova');
  expect(s.prestigeLevel).toBe(0); expect(s.lastTick).toBe(1000);
});
```

- [ ] **Step 3:** `npx vitest run` → FAIL (modules introuvables).
- [ ] **Step 4:** Implémenter types, data, state, format. Règle de format : `<10` → 1 décimale ; `<1000` → entier tronqué (`Math.floor`) ; puis K/M/B/T avec 2 décimales ; `≥1e15` → `toExponential(2)` sans `+`.
- [ ] **Step 5:** `npx vitest run` → PASS ; `npx tsc --noEmit` → aucune erreur.
- [ ] **Step 6:** Commit `"Scaffold project with game types, data and number formatting"`.

### Task 2: Économie — coûts, équipage, achat

**Files:**
- Create: `src/game/economy.ts`
- Test: `tests/economy.test.ts`

**Interfaces:**
- Consumes: `GameState`, `MODULES`, `newGame`
- Produces:
  - `moduleCost(state: GameState, id: ModuleId): Partial<Record<ResourceId, number>>` — `ceil(base × 1.15^owned)`
  - `crewCapacity(state: GameState): number` — `3 + 2 × quarters`
  - `crewUsed(state: GameState): number` — somme des modules hors quarters
  - `isModuleUnlocked(state: GameState, id: ModuleId): boolean`
  - `canBuyModule(state: GameState, id: ModuleId): boolean`
  - `buyModule(state: GameState, id: ModuleId): GameState` — renvoie le même objet `state` si achat impossible

- [ ] **Step 1: Write the failing tests**

```ts
import { newGame } from '../src/game/state';
import { moduleCost, buyModule, canBuyModule, crewCapacity } from '../src/game/economy';
const g = () => newGame(0);
test('coût croissant', () => {
  const s = { ...g(), modules: { ...g().modules, drill: 3 } };
  expect(moduleCost(s, 'drill')).toEqual({ ore: 16 }); // ceil(10*1.15^3)=15.2→16
});
test('achat déduit le coût', () => {
  const s = buyModule(g(), 'drill');
  expect(s.modules.drill).toBe(1); expect(s.resources.ore).toBe(10);
});
test('ressources insuffisantes → inchangé', () => {
  const s0 = g(); expect(buyModule(s0, 'lab')).toBe(s0);
});
test('équipage plein → inchangé', () => {
  const s0 = { ...g(), resources: { ...g().resources, ore: 1e6 }, modules: { ...g().modules, drill: 3 } };
  expect(crewCapacity(s0)).toBe(3);
  expect(canBuyModule(s0, 'solar')).toBe(false);
  expect(canBuyModule(s0, 'quarters')).toBe(true);
});
test('raffinerie verrouillée sans recherche', () => {
  const s0 = { ...g(), resources: { ...g().resources, ore: 1e6 } };
  expect(canBuyModule(s0, 'refinery')).toBe(false);
  expect(canBuyModule({ ...s0, research: ['refinery_unlock'] }, 'refinery')).toBe(true);
});
test('ne mute pas', () => { const s0 = g(); buyModule(s0, 'drill'); expect(s0.modules.drill).toBe(0); });
```

- [ ] **Step 2:** Run → FAIL. **Step 3:** Implémenter. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `"Add module costs, crew limits and purchasing"`.

### Task 3: Simulation — taux et tick

**Files:**
- Create: `src/game/simulation.ts`, `src/game/research.ts` (seulement `productionMultiplier` ici ; achat en Task 4)
- Test: `tests/simulation.test.ts`

**Interfaces:**
- Consumes: Task 1–2
- Produces:
  - `productionMultiplier(state: GameState, target: ModuleId | 'all'): number` (dans `research.ts`) — produit des effets de recherche ; Task 4 l'étend si besoin, signature figée
  - `interface Rates { perSecond: Record<ResourceId, number>; energyProduced: number; energyConsumed: number; energyEff: number; oxygenEff: number }`
  - `computeRates(state: GameState): Rates`
  - `tick(state: GameState, dt: number): GameState` — dt en secondes ; `dt ≤ 0` → renvoie `state` ; met `lastTick += dt*1000`

Multiplicateur final d'un module = recherche(module) × recherche('all') × planète(ressource produite ; `solar` utilise la clé `energy`) × `(1 + 0.25 × prestigeLevel)`. La consommation n'est pas multipliée.

- [ ] **Step 1: Write the failing tests**

```ts
import { newGame } from '../src/game/state';
import { computeRates, tick } from '../src/game/simulation';
const withMods = (m: object, extra: object = {}) => ({ ...newGame(0), modules: { ...newGame(0).modules, ...m }, ...extra });
test('énergie suffisante', () => {
  const r = computeRates(withMods({ drill: 2, solar: 1 }));
  expect(r.energyEff).toBe(1); expect(r.perSecond.ore).toBeCloseTo(2);
});
test('déficit énergétique au prorata', () => {
  const r = computeRates(withMods({ drill: 4, solar: 1 }));
  expect(r.energyEff).toBeCloseTo(0.5); expect(r.perSecond.ore).toBeCloseTo(2);
});
test('équipage consomme de l’oxygène', () => {
  const r = computeRates(withMods({ quarters: 1 })); // crew 5
  expect(r.perSecond.oxygen).toBeCloseTo(-0.5);
});
test('oxygène épuisé ralentit tout sans passer sous 0', () => {
  const s = withMods({ drill: 1, solar: 1, quarters: 1 });
  const s2 = tick({ ...s, resources: { ...s.resources, oxygen: 0 } }, 10);
  expect(s2.resources.oxygen).toBe(0);
  expect(computeRates({ ...s, resources: { ...s.resources, oxygen: 0 } }).oxygenEff).toBe(0);
});
test('tick accumule', () => {
  const s2 = tick(withMods({ drill: 1, solar: 1 }), 10);
  expect(s2.resources.ore).toBeCloseTo(30); expect(s2.lastTick).toBe(10000);
});
test('raffinerie limitée par le minerai', () => {
  const s = withMods({ refinery: 1, solar: 2 }, { research: ['refinery_unlock'] });
  const s2 = tick({ ...s, resources: { ...s.resources, ore: 5 } }, 10);
  expect(s2.resources.ore).toBeGreaterThanOrEqual(0); expect(s2.resources.credits).toBeCloseTo(1);
});
test('planète et prestige', () => {
  const r = computeRates(withMods({ drill: 1, solar: 1 }, { planet: 'ferros', prestigeLevel: 2 }));
  // solaire 2×0.5=1×1.5 → 1.5 ≥ 1 ; ore 1×2×1.5 = 3
  expect(r.perSecond.ore).toBeCloseTo(3);
});
test('dt négatif', () => { const s = newGame(0); expect(tick(s, -5)).toBe(s); });
```

- [ ] **Step 2:** Run → FAIL. **Step 3:** Implémenter. Dans `tick`, borner chaque ressource à `max(0, valeur)` ; pour la raffinerie, ratio = `min(1, oreDisponible / (consoOre × dt))` appliqué à sa production de crédits et à sa consommation. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `"Add production simulation with energy, oxygen and crew constraints"`.

### Task 4: Recherche

**Files:**
- Modify: `src/game/research.ts`
- Test: `tests/research.test.ts`

**Interfaces:**
- Consumes: `productionMultiplier` (Task 3), `RESEARCH`
- Produces:
  - `canResearch(state: GameState, id: ResearchId): boolean` — pas déjà acquise, prérequis acquis, `research ≥ cost`
  - `buyResearch(state: GameState, id: ResearchId): GameState` — renvoie `state` si impossible

- [ ] **Step 1: Write the failing tests**

```ts
import { newGame } from '../src/game/state';
import { canResearch, buyResearch, productionMultiplier } from '../src/game/research';
const rich = () => ({ ...newGame(0), resources: { ...newGame(0).resources, research: 5000 } });
test('achat', () => { const s = buyResearch(rich(), 'improved_drills'); expect(s.research).toContain('improved_drills'); expect(s.resources.research).toBe(4950); });
test('prérequis', () => { expect(canResearch(rich(), 'automation')).toBe(false); });
test('pas deux fois', () => { const s = buyResearch(rich(), 'hydroponics'); expect(buyResearch(s, 'hydroponics')).toBe(s); });
test('multiplicateurs', () => {
  const s = { ...rich(), research: ['improved_drills', 'efficient_panels', 'automation', 'deep_core'] as const };
  expect(productionMultiplier({ ...s, research: [...s.research] }, 'drill')).toBe(6);
  expect(productionMultiplier({ ...s, research: [...s.research] }, 'all')).toBe(1.5);
});
```

- [ ] **Step 2–4:** FAIL → implémenter → PASS.
- [ ] **Step 5:** Commit `"Add research tree"`.

### Task 5: Sauvegarde et progression hors-ligne

**Files:**
- Create: `src/game/save.ts`
- Test: `tests/save.test.ts`

**Interfaces:**
- Consumes: `newGame`, `tick`
- Produces:
  - `SAVE_KEY = 'base-spatiale-save'`
  - `saveGame(storage: Storage, state: GameState): void`
  - `loadGame(storage: Storage, now: number): { state: GameState; offlineSeconds: number }` — si absent/corrompu/version ≠ 1 → `newGame(now)` et 0 ; sinon applique `tick` par pas de 10 s sur `clamp((now - lastTick)/1000, 0, 28800)`, puis fixe `lastTick = now`

- [ ] **Step 1: Write the failing tests** (Storage factice : objet avec `getItem/setItem` sur une `Map`)

```ts
test('aller-retour', ...)          // save puis load à now = lastTick → state égal, offlineSeconds 0
test('JSON corrompu', ...)         // setItem(SAVE_KEY, '{oops') → nouvelle partie, offlineSeconds 0
test('mauvaise version', ...)      // version: 2 → nouvelle partie
test('hors-ligne', ...)            // drill 1 + solar 1, load 100 s plus tard → ore ≈ 20 + 100, offlineSeconds 100
test('plafond 8 h', ...)           // load 24 h plus tard → offlineSeconds 28800
test('horloge qui recule', ...)    // now < lastTick → offlineSeconds 0, ressources inchangées
```

- [ ] **Step 2–4:** FAIL → implémenter (valider aussi que `resources`/`modules` sont des objets, sinon nouvelle partie) → PASS.
- [ ] **Step 5:** Commit `"Add save/load with offline progress"`.

### Task 6: Colonies (prestige)

**Files:**
- Create: `src/game/colony.ts`
- Test: `tests/colony.test.ts`

**Interfaces:**
- Consumes: `newGame`, `PLANETS`
- Produces:
  - `colonyCost(state: GameState): number` — `1000 × 5^prestigeLevel`
  - `canLaunchColony(state: GameState): boolean`
  - `launchColony(state: GameState, planet: PlanetId, now: number): GameState` — `newGame(now, planet, prestigeLevel + 1)` ; renvoie `state` si impossible

- [ ] **Step 1: Write the failing tests**

```ts
test('coût', () => expect(colonyCost({ ...newGame(0), prestigeLevel: 2 })).toBe(25000));
test('lancement', () => {
  const s = { ...newGame(0), resources: { ...newGame(0).resources, credits: 1000, ore: 999 }, modules: { ...newGame(0).modules, drill: 5 }, research: ['hydroponics'] };
  const n = launchColony(s, 'helios', 50);
  expect(n.prestigeLevel).toBe(1); expect(n.planet).toBe('helios');
  expect(n.modules.drill).toBe(0); expect(n.research).toEqual([]); expect(n.resources.ore).toBe(20); expect(n.lastTick).toBe(50);
});
test('crédits insuffisants', () => { const s = newGame(0); expect(launchColony(s, 'aqua', 0)).toBe(s); });
```

- [ ] **Step 2–4:** FAIL → implémenter → PASS.
- [ ] **Step 5:** Commit `"Add colony prestige"`.

### Task 7: Interface et boucle de jeu

**Files:**
- Create: `src/ui/render.ts`, `src/ui/style.css`
- Modify: `src/main.ts`, `index.html`

**Interfaces:**
- Consumes: toutes les fonctions du cœur
- Produces: `mountUI(root: HTMLElement, getState: () => GameState, dispatch: (fn: (s: GameState) => GameState) => void): { update(): void }`

Comportement :
- **Barre du haut** : minerai, oxygène, recherche, crédits (valeur + `+x/s` via `formatNumber`, taux négatif en rouge), énergie `produite / consommée` (rouge si `energyEff < 1`), équipage `utilisé / capacité`.
- **Onglets** Construction / Recherche / Colonies (Colonies visible dès que `credits > 0` ou `prestigeLevel > 0`).
- **Construction** : grille de cartes, une par module débloqué : nom, nombre possédé, production/consommation, coût ; bouton « Construire » désactivé si `!canBuyModule`.
- **Recherche** : liste ; acquises marquées « ✓ », indisponibles grisées avec prérequis affichés.
- **Colonies** : coût, bonus actuel/prochain, un bouton par planète avec ses modificateurs, confirmation `window.confirm` avant reset.
- **Accueil** : si `offlineSeconds > 60`, bandeau « Pendant votre absence (Xh Ym)… » refermable.
- `main.ts` : `loadGame(localStorage, Date.now())`, boucle `setInterval` 100 ms → `tick(state, (now - lastTick)/1000)` puis `update()` ; `saveGame` toutes les 10 s et sur `visibilitychange`/`beforeunload`.
- CSS : thème sombre spatial, une colonne sous 700 px, boutons ≥ 44 px de haut.
- `update()` ne reconstruit pas tout le DOM à chaque tick : créer les éléments une fois, mettre à jour textes et `disabled`.

- [ ] **Step 1:** Implémenter.
- [ ] **Step 2:** `npm run build` → succès ; `npm test` → tout vert.
- [ ] **Step 3:** Vérif manuelle avec Playwright (`npm run dev`) : construire une foreuse et un panneau, constater que le minerai monte ; recharger la page, constater la sauvegarde ; capture d'écran en 390 px de large, une colonne.
- [ ] **Step 4:** Mettre à jour `README.md` (description, `npm install`, `npm run dev`, `npm test`).
- [ ] **Step 5:** Commit `"Add game UI, loop and autosave"`.
