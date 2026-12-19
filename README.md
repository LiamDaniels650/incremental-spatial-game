# Empire

Jeu de gestion d'entreprise au tour par tour, dans le navigateur. On démarre avec un étal au marché et une cuisine, puis on ouvre une boulangerie, on recrute, on affronte les concurrents et on fait grandir l'entreprise jusqu'à plusieurs boutiques. Un tour = un jour, avancé par le joueur.

## Lancer le jeu

```bash
npm install
npm run dev      # serveur de développement
npm test         # tests
npm run build    # vérification des types + version de production dans dist/
```

## Organisation

- `src/core` : calendrier, formats, hasard reproductible, état de la partie, sauvegardes.
- `src/content` : tout le contenu en données (produits, clients, quartiers, concurrents, employés, événements, missions…).
- `src/systems` : la simulation, en fonctions pures (`resolveDay(state) → { state, report }`).
- `src/ui` : l'interface Svelte.
- `docs/superpowers/specs` : la conception et le contenu détaillé de chaque jalon.

## Ajouter du contenu

Ajouter un produit, un quartier, un événement ou une mission se fait dans `src/content`, sans toucher au moteur. Les tests de `tests/content.test.ts` vérifient que les références sont cohérentes.
