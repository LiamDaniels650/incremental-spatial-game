# Contenu du jalon 1 — Ères 1 et 2

Complète `2026-12-19-base-spatiale-design.md`. Toutes les valeurs ci-dessous sont des **valeurs de départ** : la tâche d'équilibrage du plan peut les ajuster (en gardant la structure) pour respecter le rythme visé du design.

Notation : « /s » = par seconde et par niveau. Coût d'un niveau `L → L+1` = `coût de base × croissance^L` (le niveau 0 → 1 est la construction).

## 1. Ressources

| id | nom | stockée | rôle |
|---|---|---|---|
| `ore` | Minerai | oui | ressource de base |
| `oxygen` | Oxygène | oui | respiré par l'équipage |
| `research` | Données | oui | paie la recherche |
| `metal` | Métal raffiné | oui | modules avancés |
| `components` | Composants | oui | ère 2 |
| `energy` | Énergie | **non** | bilan production / consommation |
| `crew` | Équipage | **non** | capacité (quartiers) / besoin (modules) |
| `plans` | Plans | oui, permanente | monnaie de refondation |

Départ d'une partie (et de chaque refondation) : minerai 30, oxygène 100, le reste 0.

## 2. Grille

- Départ : 3×3. Agrandissements : 4×4, 5×5 (ère 1), 6×6, 7×7 (ère 2). Un agrandissement ajoute des baies vides autour, sans déplacer les modules (la grille est recentrée : chaque module garde ses voisins).
- La baie centrale contient le **Module de commandement** (`command`) : non démolissable, non déplaçable, niveau fixe 1, fournit équipage 3 et **oxygène 0.5/s** (air de secours, insensible au manque d'oxygène : empêche tout blocage si l'oxygène tombe à zéro), consomme énergie 0. **Minerai de secours 0.5/s**, seulement quand la station ne produit plus aucune énergie (empêche le blocage « plus d'énergie, plus de minerai pour racheter un panneau »).
- Actions sur une baie : **construire** (si vide), **améliorer** ×1 / ×10 / max, **démolir** (aucun remboursement, confirmation), **échanger** avec une autre baie (gratuit ; ère 2 seulement).

## 3. Contraintes

- `efficacitéÉnergie = min(1, énergieProduite / énergieConsommée)` (1 si consommation 0) ; multiplie la production de tout module qui consomme de l'énergie.
- `efficacitéÉquipage = min(1, capacité / besoin)` ; multiplie la production de tout module qui demande de l'équipage.
- Chaque membre d'équipage occupé (`min(besoin, capacité)`) respire **0.1 oxygène/s**.
- Si le stock d'oxygène est à 0 et que la production d'oxygène est inférieure à la consommation : `efficacitéOxygène = production / consommation`, appliquée à tous les modules sauf panneaux solaires, recycleurs, serres et extracteurs de glace.
- Un module qui consomme une ressource stockée (raffinerie, usine) tourne au prorata de ce qui est disponible pendant le tick. Aucune ressource stockée ne devient négative.

## 4. Modules

| id | nom | coût de base | croiss. | produit /s | consomme /s | équipage | débloqué par |
|---|---|---|---|---|---|---|---|
| `drill` | Foreuse | ore 10 | 1.15 | ore 1 | énergie 1 | 1 | départ |
| `solar` | Panneau solaire | ore 15 | 1.15 | énergie 3 | — | 0 | départ |
| `recycler` | Recycleur d'O₂ | ore 30 | 1.17 | oxygène 1.5 | énergie 1 | 1 | départ |
| `quarters` | Quartiers | ore 40 | 1.20 | équipage +5 | énergie 0.5 | 0 | départ |
| `lab` | Laboratoire | ore 150, oxygène 50 | 1.25 | données 0.5 | énergie 2 | 2 | 200 minerai produits au total |
| `refinery` | Raffinerie | ore 1 000 | 1.20 | métal 0.5 | ore 4, énergie 3 | 2 | rech. `raffinage` |
| `deep_drill` | Foreuse profonde | ore 5 000, métal 200 | 1.18 | ore 15 | énergie 4 | 2 | rech. `forage_profond` |
| `hydro` | Serre hydroponique | ore 20 000, métal 500 | 1.18 | oxygène 12 | énergie 3 | 2 | rech. `hydroponie` |
| `fusion` | Réacteur à fusion | métal 2 000 | 1.20 | énergie 40 | — | 3 | rech. `fusion` |
| `datacenter` | Centre de calcul | métal 5 000 | 1.22 | données 6 | énergie 10 | 3 | rech. `calcul` |
| `battery` | Batterie | métal 3 000 | 1.20 | — (synergies) | — | 0 | rech. `stockage_energie` |
| `assembler` | Usine de composants | métal 10 000 | 1.20 | composants 0.2 | métal 2, énergie 15 | 4 | rech. `electronique` |
| `spaceport` | Spatioport | métal 50 000, composants 200 | 1.30 | — | énergie 10 | 3 | rech. `capteurs` |
| `shield` | Bouclier déflecteur | composants 100 | 1.25 | — | énergie 20 | 1 | rech. `deflecteurs` |
| `garden` | Jardin de détente | métal 20 000, oxygène 10 000 | 1.25 | — (synergies) | énergie 2 | 1 | rech. `bien_etre` |
| `ice` | Extracteur de glace | ore 2 000, métal 100 | 1.18 | oxygène 5, ore 2 | énergie 2 | 1 | 1re refondation |
| `wind` | Collecteur de vent solaire | métal 1 000 | 1.20 | énergie 25 | — | 0 | 4e refondation ; uniquement en bordure de grille |
| `geothermal` | Puits géothermique | ore 3 000, métal 300 | 1.18 | énergie 12 | — | 1 | rech. `geothermie` |
| `smelter` | Haut fourneau | ore 8 000, métal 1 500 | 1.20 | métal 3 | ore 20, énergie 8 | 3 | rech. `metallurgie` |
| `observatory` | Observatoire | métal 8 000 | 1.22 | données 2 | énergie 4 | 2 | rech. `astronomie` |
| `drone_bay` | Baie de drones | métal 20 000, composants 300 | 1.22 | ore 50, métal 2 | énergie 12 | 0 | rech. `drones` |
| `cryo` | Laboratoire cryogénique | oxygène 50 000, composants 500 | 1.24 | données 25 | énergie 25 | 4 | rech. `cryogenie` |
| `antimatter` | Réacteur à antimatière | composants 100 000 | 1.30 | énergie 1 000 | — | 5 | 10e refondation |

Effets spéciaux par niveau :
- **Spatioport** : récompenses des événements +20 % par niveau (sur tous les spatioports cumulés).
- **Bouclier** : effets négatifs des événements −15 % par niveau cumulé, maximum −75 % ; débloque des choix « bouclier » dans certains événements.

## 5. Synergies (ère 2)

Entre baies **orthogonalement adjacentes**. Le bonus s'applique à la production du module **cible** pour chaque voisin **source** présent (indépendamment du niveau du voisin). Les bonus d'une baie s'additionnent : `multiplicateur = max(0.1, 1 + Σ bonus)`.

| # | source → cible | bonus par voisin | débloqué par |
|---|---|---|---|
| 1 | Batterie → Panneau solaire | +25 % | ère 2 |
| 2 | Batterie → Réacteur à fusion | +25 % | ère 2 |
| 3 | Foreuse ou Foreuse profonde → Raffinerie | +20 % | ère 2 |
| 4 | Laboratoire ou Centre de calcul → Laboratoire ou Centre de calcul | +15 % | ère 2 |
| 5 | Serre hydroponique → Quartiers | +20 % (capacité) | ère 2 |
| 6 | Recycleur → Serre hydroponique | +20 % | ère 2 |
| 7 | Jardin → Quartiers, Laboratoire | +15 % | ère 2 |
| 8 | Raffinerie → Usine de composants | +20 % | ère 2 |
| 9 | Spatioport → Usine de composants | +20 % | ère 2 |
| 10 | Foreuse ou Foreuse profonde → Laboratoire | **−15 %** (vibrations) | ère 2 |
| 11 | Réacteur à fusion → Quartiers | **−10 %** (radiations) | ère 2 |
| 12 | Recycleur → Extracteur de glace | +25 % | 1re refondation |
| 13 | Foreuse → Foreuse profonde | +30 % | 2e refondation |
| 14 | Commandement → Centre de calcul (« Cœur de station ») | +100 % | 5e refondation |
| 15 | Foreuse profonde → Puits géothermique | +20 % | ère 2 |
| 16 | Réacteur à fusion → Haut fourneau | +20 % | ère 2 |
| 17 | Observatoire → Laboratoire, Centre de calcul | +20 % | ère 2 |
| 18 | Baie de drones → Foreuse, Foreuse profonde | +15 % | ère 2 |
| 19 | Serre hydroponique → Laboratoire cryogénique | +25 % | ère 2 |
| 20 | Haut fourneau → Quartiers | **−15 %** (chaleur) | ère 2 |
| 21 | Atteindre 400 niveaux de modules au total | métal 3 000 |
| 22 | Produire 40 000 métal au total | données 3 000 |
| 23 | Produire 100 000 métal au total | métal 8 000 |
| 24 | Baie de drones → Baie de drones (« Essaim ») | +20 % | 6e refondation |

L'interface affiche sur chaque baie le multiplicateur de synergie, et en survol / appui la liste des voisins qui y contribuent.

## 6. Recherche

| id | nom | coût | prérequis | effet |
|---|---|---|---|---|
| `forets_trempes` | Forets trempés | données 20 | — | Foreuse ×2 |
| `cellules_pv` | Cellules photovoltaïques | données 30 | — | Panneau solaire ×2 |
| `filtres_o2` | Filtres améliorés | données 40 | — | Recycleur ×2 |
| `couchettes` | Couchettes superposées | données 60 | — | Quartiers ×1.5 |
| `raffinage` | Raffinage | données 100 | — | débloque Raffinerie |
| `logistique` | Logistique | données 150 | raffinage | tous les coûts de modules ×0.9 |
| `mise_en_veille` | Mise en veille | données 200 | — | plafond hors-ligne 8 h → 16 h |
| `extension_1` | Extension modulaire I | données 250 | — | grille 4×4 |
| `forage_profond` | Forage profond | données 400 | forets_trempes, raffinage | débloque Foreuse profonde |
| `hydroponie` | Hydroponie | données 500 | filtres_o2 | débloque Serre |
| `alliages` | Alliages | données 800 | raffinage | Raffinerie ×2 |
| `fusion` | Fusion contrôlée | données 1 500 | cellules_pv, alliages | débloque Réacteur à fusion |
| `calcul` | Calcul distribué | données 2 500 | alliages | débloque Centre de calcul |
| `automatisation` | Automatisation | données 5 000 | calcul | toute production ×1.5 |
| `extension_2` | Extension modulaire II | données 8 000 | extension_1, automatisation | grille 5×5 |
| `geothermie` | Géothermie | données 600 | forage_profond | débloque Puits géothermique |
| `lampes_uv` | Lampes UV | données 900 | hydroponie | Serre ×2 |
| `metallurgie` | Métallurgie | données 1 200 | alliages | débloque Haut fourneau |
| `forets_diamant` | Forets diamantés | données 3 000 | forage_profond | Foreuse profonde ×2 |
| `fusion_avancee` | Fusion avancée | données 6 000 | fusion | Réacteur à fusion ×2 |
| `ere_station` | Plans de la station | données 15 000, métal 30 000 | automatisation, extension_2 | **débloque l'ère 2** |
| `stockage_energie` | Stockage d'énergie | données 30 000 | ere_station | débloque Batterie |
| `electronique` | Électronique | données 50 000 | ere_station | débloque Usine de composants |
| `capteurs` | Capteurs longue portée | données 80 000 | electronique | événements ×1.5 plus fréquents ; débloque Spatioport |
| `deflecteurs` | Déflecteurs | données 120 000 | electronique | débloque Bouclier |
| `bien_etre` | Bien-être | données 150 000 | ere_station | débloque Jardin |
| `extension_3` | Extension modulaire III | données 300 000, composants 500 | extension_2, electronique | grille 6×6 |
| `hibernation` | Hibernation | données 500 000 | mise_en_veille, ere_station | plafond hors-ligne 16 h → 48 h |
| `supraconducteurs` | Supraconducteurs | données 1e6, composants 2 000 | electronique | toute production d'énergie ×2 |
| `extension_4` | Extension modulaire IV | données 3e6, composants 10 000 | extension_3 | grille 7×7 |
| `ingenierie_quantique` | Ingénierie quantique | données 1e7, composants 50 000 | supraconducteurs, extension_4 | toute production ×2 |
| `astronomie` | Astronomie | données 40 000 | ere_station | débloque Observatoire |
| `protocoles_crise` | Protocoles de crise | données 60 000 | ere_station | événements ×1.25 plus fréquents |
| `drones` | Drones autonomes | données 200 000, composants 300 | electronique | débloque Baie de drones |
| `cryogenie` | Cryogénie | données 400 000, composants 500 | bien_etre, electronique | débloque Laboratoire cryogénique |
| `nanomateriaux` | Nanomatériaux | données 2e6, composants 5 000 | supraconducteurs | toute production ×1.5 |

## 7. Événements (ère 2)

- Apparition en jeu actif uniquement, intervalle aléatoire **4 à 8 minutes** (÷1.5 avec `capteurs`). Un seul événement à la fois. Il expire après **2 minutes** sans réponse : aucun effet.
- **Variation** : chaque apparition tire un facteur d'ampleur aléatoire 0.8–1.5 appliqué aux gains/coûts, et ±25 % sur les durées.
- Les montants s'expriment en **« N s de production »** : N secondes de la production actuelle de cette ressource (minimum 10 unités), multipliées par l'ampleur et le bonus de spatioport (gains) ou réduits par le bouclier (pertes).
- Briques d'effet : `gain(ressource, secondes)`, `coût(ressource, secondes)` (choix grisé si inabordable), `multiplicateur(cible, facteur, durée)` (cible = module, `all`, `energyUse` ou `crew`), `désactiver baie aléatoire(type?, durée)`, `chance(p, effets si oui, effets si non)`, `plans(n)`.

| id | titre | condition | choix |
|---|---|---|---|
| `tempete_solaire` | Tempête solaire | possède un panneau | **Replier les panneaux** : panneaux ×0 pendant 60 s · **Laisser déployés** : 50 % panneaux ×3 pendant 120 s, sinon panneaux ×0.5 pendant 300 s · **Activer le bouclier** (bouclier requis) : panneaux ×2 pendant 120 s |
| `meteorites` | Pluie de météorites | — | **Abriter l'équipage** : tout ×0.5 pendant 60 s · **Récupérer les débris** : gain minerai 300 s ; 30 % une baie aléatoire désactivée 180 s · **Bouclier** (requis) : gain minerai 120 s |
| `cargo` | Cargo de passage | — | **Minerai contre métal** : coût minerai 120 s, gain métal 240 s · **Acheter des données** : coût métal 300 s, gain données 600 s · **Ignorer** |
| `panne_recycleur` | Panne de recycleur | possède un recycleur | **Réparer** : coût métal 60 s · **Ignorer** : recycleurs ×0.6 pendant 300 s |
| `filon` | Découverte géologique | — | **Forer** : foreuses et foreuses profondes ×3 pendant 180 s · **Analyser** : gain données 300 s |
| `signal` | Signal inconnu | — | **Décoder** : gain données 600 s · **Ignorer** |
| `epuisement` | Équipage épuisé | — | **Jour de repos** : tout ×0.7 pendant 120 s, puis tout ×1.5 pendant 300 s · **Continuer** : équipage ×0.8 pendant 300 s |
| `fuite_energie` | Fuite d'énergie | — | **Délester** : consommation d'énergie ×0.7 et tout ×0.8 pendant 180 s · **Réparer** : coût métal 90 s |
| `comete` | Comète proche | — | **Capturer de la glace** : gain oxygène 600 s · **Observer** : gain données 200 s |
| `inspection` | Inspection de routine | — | **Coopérer** : gain données 120 s et tout ×1.1 pendant 600 s · **Écourter** : gain minerai 60 s |
| `surcharge` | Surcharge du réacteur | possède un réacteur | **Purger** : réacteurs ×0 pendant 60 s · **Pousser** : réacteurs ×3 pendant 120 s ; 25 % un réacteur désactivé 300 s |
| `anomalie` | Anomalie spatiale | 3e refondation ; tirage 10 % | **Étudier** : données ×5 pendant 300 s · **Exploiter** : +1 plan |
| `contrebandiers` | Contrebandiers | — | **Acheter des composants** : coût métal 300 s, gain composants 300 s · **Les chasser** : gain métal 60 s · **Ignorer** |
| `epidemie` | Fièvre spatiale | — | **Quarantaine** : équipage ×0.5 pendant 120 s · **Laisser courir** : 50 % aucun effet, sinon tout ×0.6 pendant 300 s |
| `fete` | Anniversaire de la station | — | **Organiser une fête** : coût oxygène 120 s, tout ×1.3 pendant 600 s · **Continuer le travail** : gain minerai 120 s |
| `drones_deregles` | Drones déréglés | possède une baie de drones | **Reprogrammer** : coût composants 60 s · **Laisser faire** : 50 % baies de drones ×3 pendant 180 s, sinon une baie de drones désactivée 300 s |
| `eruption` | Éruption cryovolcanique | possède un puits géothermique | **Capter l'énergie** : puits ×4 pendant 120 s · **Récolter la glace** : gain oxygène 120 s |
| `epave` | Épave dérivante | — | **Récupérer la coque** : gain métal 400 s · **Fouiller les archives** : gain données 400 s · **Démonter l'électronique** : gain composants 60 s |
| `alignement` | Alignement planétaire | possède un observatoire | **Observer** : données ×3 pendant 300 s · **Calibrer les panneaux** : panneaux ×2 pendant 300 s |
| `greve` | Revendications de l'équipage | — | **Accorder une prime** : coût métal 180 s, tout ×1.2 pendant 600 s · **Refuser** : équipage ×0.7 pendant 300 s |
| `convoi` | Convoi marchand | 8e refondation ; tirage 30 % | **Grand échange** : coût minerai 600 s, gain composants 600 s · **Investir** : coût métal 600 s, gain données 1 200 s |

## 8. Refondation de la station

- « Probabilité favorable » d'un `chance` = sa branche `then` ; `bonne_etoile` ajoute 0.15 à `p` (max 1).
- **Disponible** quand `ere_station` est acquise et que le gain de plans ≥ 1.
- **Gain** : `plans = floor(10 × (métalProduitCetteRefondation / 1e7)^0.4)` (1 plan vers 32 000 métal, 10 plans à 1e7 ; réglé par simulation pour une première refondation vers 10 h).
- **Bonus permanent** : toute production × `(1 + 0.02 × plansGagnésAuTotal)`.
- **Réinitialisé** : ressources (valeurs de départ), grille (3×3 avec commandement), recherches, effets actifs, événement en cours.
- **Conservé** : plans, améliorations permanentes, objectifs, succès, statistiques, compteur de refondations, débloquages de refondation.
- **Nouveautés par refondation** (affichées avant de confirmer) : 1re → Extracteur de glace + synergie 12 ; 2e → synergie 13 ; 3e → événement Anomalie ; 4e → Collecteur de vent solaire ; 5e → synergie 14 « Cœur de station » ; 6e → synergie 21 « Essaim » ; 8e → événement Convoi marchand ; 10e → Réacteur à antimatière. Entre et au-delà : plans et bonus (les ères suivantes en ajouteront).

**Améliorations permanentes** (payées en plans) :

| id | nom | coût | effet |
|---|---|---|---|
| `demarrage_rapide` | Démarrage rapide | 5 | départ avec minerai 1 000 et oxygène 500 |
| `archives` | Archives de recherche | 10 | coûts de recherche ×0.75 |
| `grille_prefab` | Grille préfabriquée | 15 | départ en 4×4 |
| `memoire_synergies` | Mémoire des synergies | 20 | bonus de synergie positifs ×1.5 |
| `veille_longue` | Veille longue | 10 | plafond hors-ligne +8 h |
| `equipage_aguerri` | Équipage aguerri | 15 | quartiers +2 équipage par niveau |
| `economie_echelle` | Économie d'échelle | 25 | croissance de coût de tous les modules −0.01 |
| `efficacite` | Efficacité (niveaux illimités) | 3 × 2^niveau | toute production ×1.25 par niveau |
| `bonne_etoile` | Bonne étoile | 20 | probabilités favorables des événements +15 points |
| `negociateurs` | Négociateurs | 15 | coûts des événements ×0.7 |
| `sondes` | Sondes pré-déployées | 12 | événements ×1.25 plus fréquents |
| `heritage` | Héritage | 30 | chaque refondation démarre avec Raffinage et Extension modulaire I acquises |

## 9. Objectifs (journal, dans l'ordre)

Un seul objectif actif à la fois ; récompense versée à l'accomplissement.

| # | objectif | récompense |
|---|---|---|
| 1 | Construire un panneau solaire | minerai 10 |
| 2 | Construire une foreuse | minerai 10 |
| 3 | Posséder 100 minerai | minerai 25 |
| 4 | Construire un recycleur d'O₂ | oxygène 50 |
| 5 | Monter une foreuse au niveau 5 | minerai 100 |
| 6 | Construire des quartiers | minerai 100 |
| 7 | Construire un laboratoire | données 10 |
| 8 | Acquérir une recherche | données 20 |
| 9 | Remplir toute la grille 3×3 | minerai 500 |
| 10 | Acquérir Raffinage | minerai 1 000 |
| 11 | Produire 100 métal au total | métal 50 |
| 12 | Acquérir Extension modulaire I | données 200 |
| 13 | Atteindre 50 niveaux de modules au total | métal 200 |
| 14 | Construire une Foreuse profonde | minerai 10 000 |
| 15 | Construire un Puits géothermique | métal 500 |
| 16 | Construire un Réacteur à fusion | métal 1 000 |
| 17 | Construire un Haut fourneau | minerai 50 000 |
| 18 | Construire un Centre de calcul | données 2 000 |
| 19 | Acquérir Automatisation | métal 5 000 |
| 20 | Acquérir Extension modulaire II | données 5 000 |
| 21 | Atteindre 400 niveaux de modules au total | métal 3 000 |
| 22 | Produire 40 000 métal au total | données 3 000 |
| 23 | Produire 100 000 métal au total | métal 8 000 |
| 24 | Acquérir Plans de la station (ère 2) | données 10 000 |
| 25 | Activer 3 synergies positives | métal 20 000 |
| 26 | Répondre à 3 événements | données 30 000 |
| 27 | Construire un Observatoire | données 40 000 |
| 28 | Produire 100 composants au total | composants 50 |
| 29 | Construire une Baie de drones | composants 200 |
| 30 | Acquérir Extension modulaire III | composants 300 |
| 31 | Effectuer une refondation | plans 2 |
| 32 | Acheter une amélioration permanente | plans 2 |
| 33 | Construire un Laboratoire cryogénique | composants 2 000 |
| 34 | Atteindre le niveau 50 sur un module | plans 3 |
| 35 | Répondre à 25 événements | plans 3 |
| 36 | Acquérir Extension modulaire IV | plans 5 |
| 37 | Effectuer 5 refondations | plans 10 |
| 38 | Acquérir toutes les recherches | plans 20 |

Après le 38e : « Toutes les missions du jalon sont accomplies — de nouvelles arriveront avec les prochaines ères. »

## 10. Succès

Chaque succès donne **+1 % de production** (additif : `1 + 0.01 × nombre`). Conservés à vie.

| id | nom | condition |
|---|---|---|
| `minerai_1` | Premiers cailloux | 1 000 minerai produits au total |
| `minerai_2` | Mine à ciel ouvert | 1e6 minerai produits au total |
| `minerai_3` | Planète creuse | 1e9 minerai produits au total |
| `minerai_4` | Dévoreur de mondes | 1e12 minerai produits au total |
| `donnees_1` | Curiosité | 1 000 données produites |
| `donnees_2` | Encyclopédie | 1e6 données produites |
| `metal_1` | Forge | 10 000 métal produit |
| `metal_2` | Fonderie stellaire | 1e7 métal produit |
| `composants_1` | Microélectronique | 10 000 composants produits |
| `niveau_25` | Spécialiste | un module niveau 25 |
| `niveau_100` | Obsession | un module niveau 100 |
| `grille_pleine` | Pas un mètre carré | grille entièrement remplie (≥ 4×4) |
| `synergies_5` | Harmonie | 5 synergies positives actives |
| `synergies_10` | Symphonie | 10 synergies positives actives |
| `evenements_10` | Gestionnaire de crise | 10 événements résolus |
| `evenements_100` | Rien ne m'étonne | 100 événements résolus |
| `refondation_1` | Recommencer en mieux | 1 refondation |
| `refondation_5` | Architecte | 5 refondations |
| `refondation_20` | Bâtisseur éternel | 20 refondations |
| `absence_8h` | Bon retour | revenir après 8 h d'absence |
| `jeu_1j` | Habitué | 1 jour de jeu cumulé (actif + hors-ligne) |
| `jeu_7j` | Résident | 7 jours de jeu cumulé |
| `jeu_30j` | Colon permanent | 30 jours de jeu cumulé |
| `jeu_365j` | Vétéran | 365 jours de jeu cumulé |
| `toute_recherche` | Savoir absolu | toutes les recherches du jalon acquises |
| `sans_pause` | Débrouillard | atteindre l'ère 2 sans jamais manquer d'oxygène pendant la refondation en cours |
| `minerai_5` | Ceinture d'astéroïdes | 1e15 minerai produits au total |
| `composants_2` | Nanousine | 1e7 composants produits |
| `fusion_10` | Petit soleil | un Réacteur à fusion niveau 10 |
| `drones_50` | Essaim | une Baie de drones niveau 50 |
| `grille_7` | Station tentaculaire | grille 7×7 |
| `ca_tremble` | Ça tremble | une synergie négative active |
| `plans_100` | Archiviste | 100 plans gagnés au total |
| `efficacite_10` | Optimisation extrême | Efficacité niveau 10 |
| `energie_1e6` | Centrale stellaire | 1e6 énergie produite par seconde |
| `evenements_500` | Vétéran des crises | 500 événements résolus |

## 11. Statistiques affichées

Temps de jeu (actif / hors-ligne), production totale par ressource (à vie et depuis la refondation), événements résolus, refondations, plans gagnés au total, plus longue absence, plus haut niveau de module.
