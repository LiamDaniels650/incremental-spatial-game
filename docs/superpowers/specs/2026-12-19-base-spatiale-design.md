# Jeu incrémental de gestion de base spatiale — Design

## Intention
Un jeu incrémental où l'on développe une base spatiale : les chiffres montent, mais la base se *gère* (énergie, oxygène, équipage) plutôt que de se cliquer. Approuvé tel que proposé.

## Objectifs
- Jeu web une page, jouable sur ordinateur et mobile.
- Sauvegarde automatique (localStorage) + progression hors-ligne plafonnée.
- Boucle : ressources → modules → recherche → prestige (nouvelle colonie).

## Non-objectifs (v1)
- Pas de multijoueur, pas de serveur, pas de comptes.
- Pas de moteur de jeu ni de graphismes lourds.

## Anti-objectifs
- Un pur clicker sans décision : la contrainte énergie/oxygène doit compter.

## Contenu
- **Ressources** : minerai, énergie, oxygène ; plus tard crédits et données de recherche.
- **Modules** : foreuse, panneau solaire, recycleur d'oxygène, labo, quartiers d'équipage. Production continue, coût croissant (exponentiel) par achat.
- **Contraintes** : les modules consomment de l'énergie ; en déficit, la production ralentit au prorata. L'équipage permet de construire davantage mais consomme de l'oxygène.
- **Recherche** : arbre de technologies débloquant modules et multiplicateurs.
- **Prestige « Nouvelle colonie »** : reset avec bonus permanent ; chaque planète a un modificateur (peu de soleil, minerai riche…).
- **Hors-ligne** : production simulée au retour, plafonnée.
- **Interface** : ressources en haut, base en grille de modules, onglets Construction / Recherche / Colonies.

## Approches considérées
1. **TypeScript + Vite, DOM simple** (retenue) : léger, testable, idéal pour un jeu à base de chiffres et de menus.
2. Moteur de jeu (Phaser, Godot web) : rendu riche mais surdimensionné pour un incrémental, plus lourd à itérer.
3. Framework UI (React/Svelte) : confortable pour l'interface, mais dépendance en plus sans besoin réel en v1.

Choix de Claude, approuvé avec le design.

## Laissé au constructeur
Valeurs d'équilibrage exactes, liste précise des technologies et planètes, style visuel.
