# Jeu incrémental de gestion de base spatiale — Design

## Intention et pourquoi

Un jeu incrémental de gestion de base spatiale **qui se joue sur plusieurs mois, voire plusieurs années**, et où il y a **tout le temps quelque chose de nouveau**. Les chiffres montent, mais la base se *gère* : contraintes, placement, choix. Le jeu est fait pour être enrichi dans la durée par son auteur, et pour tenir seul entre deux mises à jour grâce à du contenu généré.

## Objectifs

- Durée de vie : plusieurs mois à plusieurs années de progression.
- Nouveauté continue, par deux sources :
  1. **Des ères écrites à la main**, ajoutées au fil des mises à jour, chacune apportant une mécanique qui change la façon de jouer.
  2. **Une couche générée** (événements, anomalies, puis planètes et expéditions) qui produit de la variété entre deux mises à jour et en fin de partie.
- Ajouter une ère ou du contenu = surtout ajouter des données, sans réécrire le moteur.
- Jeu web une page, jouable sur ordinateur et mobile.
- Les sauvegardes survivent à des années de mises à jour.

## Non-objectifs

- Multijoueur, serveur, comptes, synchronisation cloud.
- Graphismes animés lourds ; le jeu est fait de chiffres, de grilles et de menus.
- Publication sur stores mobiles.

## Anti-objectifs (échec même si « ça marche »)

- Répétitivité : un prestige qui rejoue exactement la même chose, ou une ère qui n'est qu'un multiplicateur de plus.
- Une sauvegarde perdue ou cassée par une mise à jour.
- Des nombres qui débordent (`Infinity`, `NaN`) à long terme.
- Un joueur bloqué des jours sans rien de nouveau à viser.
- Punir l'absence : ne pas jouer quelques jours ne doit rien détruire.

## Contraintes

- **Grands nombres** : toutes les quantités de jeu utilisent `break_eternity.js` (au-delà de 10^308) dès la première version.
- **Sauvegarde** : `localStorage`, auto toutes les 10 s et à la fermeture ; format versionné avec **migrations** successives (v1→v2→…) ; **export/import** en texte (base64) dans les options.
- **Hors-ligne** : la production continue en absence ; plafond de départ 8 h, augmentable par la recherche jusqu'à plusieurs jours. Les événements n'ont pas lieu hors-ligne.
- **Déterminisme** : toute génération utilise un générateur pseudo-aléatoire à graine stocké dans la sauvegarde.
- **Contenu typé** : tout le contenu est écrit en TypeScript typé, et une faute (identifiant inconnu, prérequis inexistant) est détectée par les tests.
- Texte joueur en français. Jouable sous 700 px de large (une colonne, cibles tactiles ≥ 44 px).

## Approches considérées

1. **TypeScript + Svelte + Vite + break_eternity.js** — *retenue par l'utilisateur.* Moteur pur testé avec Vitest, interface Svelte (mises à jour fines, adaptées à des centaines de valeurs qui changent 10×/s et à des dizaines d'écrans), contenu en fichiers de données.
2. TypeScript sans framework UI : plus léger au départ, mais l'interface devient ingérable avec sept ères.
3. Moteur de jeu (Godot, Unity) : utile pour des graphismes riches ou les stores, mais plus lourd à faire évoluer et à tester pour un jeu de chiffres et de menus.

## Architecture (décidée)

- **Moteur** (`src/core/`) : état de jeu sérialisable, boucle `tick(state, dt)` pure, registre de contenu, conditions de déblocage, migrations de sauvegarde, générateur aléatoire à graine. Aucun accès au DOM.
- **Systèmes** (`src/systems/<nom>/`) : chaque mécanique (production, grille, événements, recherche, prestige…) est un système avec sa part d'état, sa fonction de tick et ses actions. Une nouvelle ère ajoute un ou plusieurs systèmes et des données.
- **Contenu** (`src/content/`) : modules, recherches, ères, événements, objectifs, tables de génération. Données uniquement.
- **Interface** (`src/ui/`) : composants Svelte qui lisent l'état et appellent les actions ; un onglet ou panneau par système, visible seulement une fois débloqué.
- **Déblocages** : une condition commune (ressource atteinte, recherche acquise, ère atteinte, objectif rempli) sert pour tout ce qui apparaît progressivement.

## Rythme visé

- Premières minutes : une nouveauté (module, recherche, objectif) toutes les 1 à 3 minutes.
- Première heure → premier jour : une nouveauté toutes les 10 à 30 minutes ; l'ère 2 arrive en environ 1 à 2 heures.
- Ensuite : toujours au moins un objectif atteignable en quelques heures, et un objectif long en jours ou semaines.
- Le **journal d'objectifs** affiche en permanence le prochain palier pour guider le joueur.

## Feuille de route des ères

Chaque ère se débloque en atteignant un palier de l'ère précédente et ajoute une mécanique distincte :

1. **Avant-poste** — ressources, modules, contraintes énergie / oxygène / équipage, recherche de base.
2. **Station** — synergies de voisinage sur la grille, agrandissement de la grille, événements à choix, et premier prestige : la refondation de la station.
3. **Équipage** — membres nommés avec métier, expérience et moral, affectés aux modules.
4. **Expéditions** — vaisseaux envoyés vers des lieux générés (astéroïdes, épaves, anomalies) ; ressources rares et artefacts.
5. **Commerce et diplomatie** — factions, prix variables, contrats.
6. **Réseau de colonies** — grand prestige, au-dessus de la refondation : fonder une nouvelle colonie sur une planète générée ; les anciennes colonies restent actives et s'échangent des ressources.
7. **Mégastructures** — projets de très long terme et second niveau de prestige.

Transversal, dès le début et enrichi à chaque ère : objectifs, succès (avec petits bonus permanents), statistiques.

## Première version (jalon 1) — ce qui est construit maintenant

**Fondations** : tout le moteur décrit ci-dessus (grands nombres, systèmes, contenu typé, déblocages, sauvegarde versionnée et export/import, hors-ligne, générateur à graine), plus l'interface de base (barre de ressources, onglets, options, bandeau de retour hors-ligne).

**Ère 1 — Avant-poste**
- Ressources : minerai, énergie (bilan production/consommation, non stockée), oxygène, données de recherche, puis métaux raffinés.
- La base est une **grille de baies** (3×3 au départ). On construit un type de module dans une baie vide, puis on **améliore son niveau** ; le coût croît de façon exponentielle avec le niveau.
- Modules de départ : foreuse, panneau solaire, recycleur d'oxygène, quartiers d'équipage, laboratoire ; la raffinerie se débloque par la recherche.
- Contraintes : déficit d'énergie → production des consommateurs au prorata ; l'équipage (fourni par les quartiers) est nécessaire aux modules et consomme de l'oxygène ; oxygène à zéro → toute la production ralentit au prorata. Aucune ressource stockée ne devient négative.
- Recherche : un arbre de 15 à 25 technologies (multiplicateurs, nouveaux modules, plafond hors-ligne, baies supplémentaires).
- Objectifs guidant vers l'ère 2.

**Ère 2 — Station**
- **Synergies de voisinage** : certains types de modules adjacents se donnent des bonus (ex. panneau solaire à côté d'une batterie) ; déplacer ou démolir un module est possible.
- **Agrandissement** de la grille par la recherche et les ressources.
- **Événements générés** (première couche générée) : tempête solaire, panne, pluie de météorites, cargo de passage, etc. Chacun propose 2 ou 3 choix aux effets différents, apparaît de temps en temps en jeu actif, et expire s'il est ignoré sans pénalité grave. Ils sont construits à partir de modèles combinés aléatoirement pour varier.
- Nouveaux modules (batterie, et 2 à 4 autres) et recherches de l'ère.
- Succès et statistiques.
- **Refondation de la station** (premier prestige, choisi par l'utilisateur) : disponible à la fin de l'ère 2. On repart avec une grille vide et les ressources de départ, en gardant un **bonus permanent** proportionnel à la progression et une monnaie de refondation (« plans ») qui achète des améliorations permanentes. Chaque refondation **débloque quelque chose de nouveau** (module, synergie, type d'événement) pour que la partie suivante ne rejoue pas la précédente. Les recherches sont réinitialisées ; objectifs, succès et statistiques sont conservés.

Les ères 3 à 7 ne sont pas construites dans ce jalon. L'architecture doit cependant permettre de les ajouter comme de nouveaux systèmes, sans modifier les systèmes existants au-delà de points d'extension.

## Laissé au constructeur

- Valeurs d'équilibrage précises, dans le respect du rythme visé.
- Liste exacte des recherches, synergies, événements et objectifs.
- Noms des fichiers et des fonctions à l'intérieur de la structure décrite.
- Style visuel, dans un thème sombre spatial.

## Décisions prises par Claude (contestables)

- Les événements n'ont pas lieu hors-ligne.
- La base est une grille de baies dont on monte le niveau, plutôt que des modules individuels.
- Plafond hors-ligne de 8 h au départ, prolongeable par la recherche.
- Contenu écrit en TypeScript typé.
