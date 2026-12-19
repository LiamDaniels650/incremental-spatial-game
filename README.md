# Base spatiale

Jeu incrémental de gestion de base spatiale, pensé pour être joué sur des mois. On construit une station module par module sur une grille, on gère l'énergie, l'oxygène et l'équipage, on recherche de nouvelles technologies, on répond à des événements, puis on refonde la station pour repartir plus fort.

Contenu actuel (jalon 1) : ère 1 « Avant-poste » et ère 2 « Station », 23 modules, 36 recherches, 21 synergies de voisinage, 21 événements, 12 améliorations permanentes, 35 missions et 36 succès.

## Lancer le jeu

```bash
npm install
npm run dev      # serveur de développement
npm test         # tests du moteur
npm run build    # vérification des types + version de production dans dist/
npm run pacing   # simulation d'un joueur pour vérifier le rythme
```

La partie se sauvegarde dans le navigateur (localStorage) et peut être exportée depuis l'onglet Options.

## Organisation

- `src/core/` : état du jeu, grands nombres (`break_eternity.js`), boucle, hors-ligne, sauvegarde versionnée.
- `src/systems/` : mécaniques (grille, production, synergies, recherche, événements, objectifs, refondation). Fonctions pures, testées dans `tests/`.
- `src/content/` : tout le contenu du jeu, sous forme de données typées.
- `src/ui/` : interface Svelte 5.
- `docs/superpowers/specs/` : design du jeu et détail du contenu.

## Ajouter du contenu

- Un module : `src/content/modules.ts` (et son identifiant dans `ModuleId`, `src/core/types.ts`).
- Une recherche : `src/content/research.ts`.
- Une synergie : `src/content/synergies.ts`.
- Un événement : `src/content/events.ts` (effets combinables : gain, coût, multiplicateur temporaire, panne, hasard, plans).
- Une mission ou un succès : `src/content/objectives.ts`, `src/content/achievements.ts`.

`npm test` vérifie que les références entre contenus sont valides (prérequis, modules cités, etc.).

Si une mise à jour change la forme de la sauvegarde, augmenter `CURRENT_VERSION` dans `src/core/state.ts` et ajouter une migration dans `MIGRATIONS` (`src/core/save.ts`).
