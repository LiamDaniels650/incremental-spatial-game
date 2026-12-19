# Empire — contenu du jalon 1 (ères 1 à 3)

Toutes les valeurs sont des points de départ ; le joueur automatique les règle (voir la conception). Les identifiants sont ceux du code.

## 1. Départ

- Trésorerie 20 €, idées 0, réputation 20, secteur `boulangerie`, locaux `garage`, ère 1.
- Le fondateur produit **0,4 u/s** sur la première ligne débloquée et **0,02 idée/s**. Il ne coûte rien et ne s'arrête jamais.
- Prix de chaque ligne : 100 % du prix de référence, réglable de 25 % à 400 % par pas de 5 %.

## 2. Zones (multiplicateur de marché) et forces des concurrents

| ère | zone | marché × | force des concurrents × | multiple de valorisation |
|---|---|---|---|---|
| 1 | Quartier | 1 | 1 | — |
| 2 | Ville | 10 | 3 | 1 |
| 3 | Région | 100 | 9 | 1,5 → 2 pour la revente |

## 3. Secteurs et produits

Colonnes : coût unitaire (€), prix de référence (€), marché (u/s au quartier), élasticité ε, cadence d'un artisan (u/s), coût de base de l'équipement (€, ×1,15 par niveau), déblocage.

### `boulangerie` — Boulangerie « La Fournée » (disponible au départ)

| id | nom | coût | prix | marché | ε | cadence | équip. | déblocage |
|---|---|---|---|---|---|---|---|---|
| `cookies` | Cookies maison | 0,3 | 1,5 | 2 | 1,6 | 0,5 | 10 | départ |
| `croissants` | Croissants | 0,4 | 1,2 | 4 | 1,8 | 0,8 | 60 | recherche `viennoiserie` |
| `pain` | Pain au levain | 0,5 | 2 | 6 | 1,4 | 1,2 | 400 | ère 2 |
| `gateaux` | Gâteaux de fête | 6 | 30 | 0,4 | 1,2 | 0,1 | 3 000 | recherche `patisserie_fine` |
| `chocolats` | Chocolats fins | 8 | 45 | 0,5 | 1,1 | 0,12 | 40 000 | ère 3 |
| `traiteur` | Plateaux traiteur | 30 | 150 | 0,3 | 1,3 | 0,05 | 500 000 | recherche `traiteur` |

Concurrents : Boulangerie Martin (force 0,6), Pâtisserie du Marché (1), Pains & Co (1,5).

### `applis` — Studio d'applis « Pixel Garage » (renommée totale ≥ 10)

| id | nom | coût | prix | marché | ε | cadence | équip. | déblocage |
|---|---|---|---|---|---|---|---|---|
| `appli` | Petite appli mobile | 0,05 | 3 | 0,8 | 1,5 | 0,2 | 25 | départ |
| `site` | Site vitrine | 0,5 | 40 | 0,08 | 1,2 | 0,03 | 150 | recherche `web` |
| `jeu` | Jeu mobile | 0,1 | 5 | 2 | 1,7 | 0,4 | 1 500 | ère 2 |
| `saas` | Logiciel en ligne | 2 | 120 | 0,06 | 1 | 0,02 | 20 000 | recherche `cloud` |
| `ia` | Assistant IA | 10 | 600 | 0,02 | 0,9 | 0,006 | 300 000 | ère 3 |
| `plateforme` | Plateforme | 1 | 25 | 1 | 1,3 | 0,2 | 4 000 000 | recherche `plateforme` |

Fraîcheur : chaque ligne perd 1 % de fraîcheur toutes les 18 s (minimum 0,2). Attrait × fraîcheur. Mise à jour : `5 × (rang de la ligne + 1)² × 3^(ère − 1)` idées, remet à 1.
Concurrents : Appsolu (0,6), Codeurs Associés (1), MégaSoft (1,5).

### `mode` — Atelier de mode « Fil d'Or » (renommée totale ≥ 50)

| id | nom | coût | prix | marché | ε | cadence | équip. | déblocage |
|---|---|---|---|---|---|---|---|---|
| `tshirts` | T-shirts imprimés | 2 | 12 | 1 | 1,5 | 0,3 | 30 | départ |
| `robes` | Robes | 15 | 70 | 0,2 | 1,3 | 0,08 | 300 | recherche `patronage` |
| `sacs` | Sacs en cuir | 25 | 150 | 0,12 | 1,1 | 0,05 | 3 000 | ère 2 |
| `sneakers` | Baskets | 20 | 110 | 0,4 | 1,4 | 0,1 | 30 000 | recherche `semelles` |
| `couture` | Haute couture | 400 | 3 000 | 0,01 | 0,8 | 0,003 | 500 000 | ère 3 |
| `parfum` | Parfum | 5 | 80 | 0,8 | 1,2 | 0,2 | 5 000 000 | recherche `parfumerie` |

Saisons : toutes les 15 min de jeu, la graine choisit parmi les lignes débloquées une ligne « tendance » (×2,5) et une autre « démodée » (×0,6) ; avec une seule ligne, elle est tendance.
Concurrents : Maison Clément (0,6), Urban Thread (1), Luxe & Cie (1,5).

## 4. Rôles

| id | nom | salaire (€/s) | frais de recrutement (×1,07^n) | effet | ère |
|---|---|---|---|---|---|
| `artisan` | Artisan | 0,1 × 3^(ère−1) | 15 | cadence du produit sur sa ligne | 1 |
| `chercheur` | Chercheur | 0,4 × 3^(ère−1) | 60 | 0,1 idée/s | 1 |
| `commercial` | Commercial | 0,3 × 3^(ère−1) | 80 | +5 % d'attrait, toutes lignes | 1 |
| `manager` | Manager | 5 × 3^(ère−2) | 5 000 | une automatisation | 2 |

Les artisans sont comptés par ligne (le compteur n de leurs frais est le nombre total d'artisans). Licencier : gratuit, pas de remboursement.

Automatisations (une par manager, activables dans l'onglet Équipe) :
- `auto_prix` : chaque seconde, règle le prix de chaque ligne pour que la demande égale la capacité (borné 25–400 %, arrondi au pas de 5 %).
- `auto_equipement` : chaque seconde, achète le niveau d'équipement le moins cher s'il coûte moins de 10 % de la trésorerie.
- `auto_recrutement` : chaque seconde, recrute un artisan sur la ligne où la demande dépasse le plus la capacité, si les frais coûtent moins de 10 % de la trésorerie et qu'il reste de la place.
- `auto_recherche` : achète la recherche disponible la moins chère.
- `auto_mises_a_jour` (applis) : met à jour une ligne quand sa fraîcheur passe sous 0,5, si les idées suffisent.

## 5. Locaux

| id | nom | places | loyer (€/s) | prix | condition |
|---|---|---|---|---|---|
| `garage` | Garage | 4 | 0 | — | départ |
| `atelier` | Petit atelier | 12 | 1 | 1 500 | recherche `bail_commercial` |
| `boutique` | Boutique en ville | 30 | 8 | 40 000 | ère 2 |
| `entrepot` | Boutique + entrepôt | 80 | 40 | 800 000 | ère 2, recherche `logistique` |
| `usine` | Usine régionale | 250 | 200 | 20 000 000 | ère 3 |
| `siege` | Siège et usine | 800 | 1 000 | 500 000 000 | ère 3, recherche `siege_social` |

## 6. Passages d'ère

- **Ère 2 « Boutique »** : action « Ouvrir une boutique en ville », 10 000 €, exige les locaux `atelier` et la recherche `gestion`.
- **Ère 3 « PME »** : action « Devenir une PME », 1 000 000 €, exige la recherche `structuration` et les locaux `boutique` ou mieux.

## 7. Campagnes de marketing

Une par secteur, niveau L : coût `50 × 3^L × 2^(ère−1)` €, attrait × (1 + 0,25 × L). Niveau maximum : 3 en ère 1, 8 en ère 2, 15 en ère 3.

## 8. Qualité (recettes)

Par ligne, niveau q : coût `2 × 1,6^q × (rang de la ligne + 1)` idées ; attrait × (1 + 0,15 × q). Maximum : 5 en ère 1, 15 en ère 2, 30 en ère 3.

## 9. Recherches

Coût en idées. « tous » = tous secteurs.

| id | nom | coût | secteur | prérequis | effet |
|---|---|---|---|---|---|
| `organisation` | Organisation du travail | 5 | tous | — | cadence des artisans ×1,25 |
| `bail_commercial` | Bail commercial | 12 | tous | — | débloque le Petit atelier |
| `fournisseurs` | Négocier avec les fournisseurs | 20 | tous | organisation | coûts unitaires ×0,9 |
| `bouche_a_oreille` | Bouche-à-oreille | 35 | tous | — | cible de réputation +10 |
| `gestion` | Bases de la gestion | 60 | tous | bail_commercial | permet d'ouvrir une boutique |
| `formation` | Formation | 100 | tous | organisation | cadence des artisans ×1,5 |
| `comptabilite` | Comptabilité | 150 | tous | gestion | loyers ×0,8 |
| `vitrine` | Belle vitrine | 250 | tous | gestion | attrait ×1,2 |
| `logistique` | Logistique | 800 | tous | ère 2 | débloque Boutique + entrepôt |
| `management` | Management | 1 200 | tous | ère 2 | managers : frais ×0,5 |
| `fidelite` | Carte de fidélité | 2 000 | tous | ère 2 | cible de réputation +10 |
| `lean` | Production allégée | 4 000 | tous | formation, ère 2 | coûts unitaires ×0,85 |
| `marketing_digital` | Marketing numérique | 8 000 | tous | ère 2 | campagnes : effet 0,25 → 0,35 par niveau |
| `gerant` | Gérant de confiance | 12 000 | tous | management | absence plafonnée à 24 h |
| `structuration` | Structuration | 25 000 | tous | management | permet de devenir une PME |
| `robotisation` | Robotisation | 60 000 | tous | lean, ère 3 | cadence des artisans ×2 |
| `rd_avancee` | R&D avancée | 100 000 | tous | ère 3 | idées ×2 |
| `siege_social` | Siège social | 250 000 | tous | ère 3 | débloque Siège et usine |
| `marque_forte` | Marque forte | 500 000 | tous | vitrine, ère 3 | attrait ×1,5 |
| `export` | Export | 1 000 000 | tous | ère 3 | marché ×1,5 |
| `viennoiserie` | Viennoiserie | 10 | boulangerie | — | débloque Croissants |
| `four_pro` | Four professionnel | 300 | boulangerie | viennoiserie | cadence ×1,5 en boulangerie |
| `patisserie_fine` | Pâtisserie fine | 1 500 | boulangerie | ère 2 | débloque Gâteaux de fête |
| `levain` | Levain maison | 6 000 | boulangerie | ère 2 | Pain au levain : attrait ×1,5 |
| `traiteur` | Service traiteur | 150 000 | boulangerie | ère 3 | débloque Plateaux traiteur |
| `web` | Développement web | 10 | applis | — | débloque Site vitrine |
| `agile` | Méthodes agiles | 300 | applis | web | fraîcheur perdue 2× moins vite |
| `cloud` | Cloud | 1 500 | applis | ère 2 | débloque Logiciel en ligne |
| `app_store` | Mise en avant sur les stores | 6 000 | applis | ère 2 | attrait ×1,5 en applis |
| `plateforme` | Effet plateforme | 150 000 | applis | ère 3 | débloque Plateforme |
| `patronage` | Patronage | 10 | mode | — | débloque Robes |
| `bureau_style` | Bureau de style | 300 | mode | patronage | montre la tendance de la saison suivante, tendance ×3 au lieu de ×2,5 |
| `semelles` | Semelles techniques | 1 500 | mode | ère 2 | débloque Baskets |
| `defiles` | Défilés | 6 000 | mode | ère 2 | attrait ×1,5 en mode |
| `parfumerie` | Parfumerie | 150 000 | mode | ère 3 | débloque Parfum |

## 10. Emprunts (ère 2)

| id | nom | montant | intérêt (par seconde, du capital) |
|---|---|---|---|
| `pret_honneur` | Prêt d'honneur | 5 000 | 0 |
| `pret_10k` | Prêt bancaire | 10 000 | 0,00002 |
| `pret_100k` | Prêt professionnel | 100 000 | 0,00002 |
| `pret_1m` | Crédit d'investissement | 1 000 000 | 0,000015 (ère 3) |
| `pret_10m` | Financement structuré | 10 000 000 | 0,00001 (ère 3) |

Chaque offre une fois par entreprise ; remboursement total à tout moment si la trésorerie suffit.

## 11. Levées de fonds (ère 3)

| id | nom | part cédée | condition |
|---|---|---|---|
| `amorcage` | Amorçage | 10 % | valorisation ≥ 1 M€ |
| `serie_a` | Série A | 15 % | amorçage fait, valorisation ≥ 5 M€ |
| `serie_b` | Série B | 20 % | série A faite, valorisation ≥ 25 M€ |

Argent reçu : valorisation × part × 1,2. La part détenue est multipliée par (1 − part cédée).

## 12. Rachat de concurrents (ère 3)

Prix : `force × 2 000 000 × (1 + rachats déjà faits)` €. Le concurrent disparaît pour cette entreprise ; la réputation gagne 5.

## 13. Revente et talents

- Condition : ère 3 et valorisation ≥ 10 M€.
- Renommée : `floor(10 × (valorisation × partDétenue / 10⁷)^0,4)`.
- Bonus permanent : recettes × (1 + 0,02 × renommée totale gagnée).
- Talents (coût en renommée = `base × 2^niveau`) :

| id | nom | base | max | effet par niveau |
|---|---|---|---|---|
| `charisme` | Charisme | 3 | — | attrait ×1,1 |
| `gestionnaire` | Gestionnaire | 3 | 10 | salaires ×0,95 |
| `inventif` | Inventif | 4 | — | idées ×1,2 |
| `capital` | Capital de départ | 5 | 10 | trésorerie de départ ×10 |
| `reseau` | Carnet d'adresses | 6 | 10 | concurrents ×0,95 |
| `negociateur` | Négociateur | 6 | 10 | coûts unitaires ×0,95 |
| `recruteur` | Recruteur | 4 | 10 | frais de recrutement ×0,9 |
| `notoriete` | Notoriété | 5 | 5 | réputation de départ +10 |
| `patience` | Patience | 8 | 4 | absence +4 h |
| `visionnaire` | Visionnaire | 20 | 3 | garde les N premières recherches achetées (dans l'ordre) à la revente |

## 14. Événements (ère 2+)

Intervalle 4–8 min, durée de vie 2 min. Montants « M » = `max(10, recettes/s × 300)` ; « I » = `max(5, idées/s × 300)`.

| id | titre | secteur | choix |
|---|---|---|---|
| `critique` | Un critique passe | tous | Offrir la dégustation (−0,2 M, réputation +8) · L'ignorer (rien) |
| `influenceur` | Une influenceuse vous contacte | tous | Partenariat payant (−0,5 M, attrait ×1,5 pendant 10 min) · Refuser (rien) |
| `greve` | Grogne dans l'équipe | tous | Augmenter les salaires (salaires ×1,1 pendant 30 min, rien d'autre) · Tenir bon (production ×0,7 pendant 5 min) |
| `panne` | Une machine tombe en panne | tous | Réparer en urgence (−0,3 M) · Attendre le technicien (production ×0,5 pendant 5 min) |
| `commande` | Grosse commande d'un hôtel | tous | Accepter (+1 M, production ×0,8 pendant 5 min) · Décliner (rien) |
| `fisc` | Contrôle fiscal | tous | Payer un expert (−0,3 M) · Se débrouiller (50 % : rien ; 50 % : −1 M) |
| `prix_casses` | Un concurrent casse ses prix | tous | Suivre (prix de toutes les lignes ×0,9) · Miser sur la qualité (−I, réputation +3) · Ignorer (attrait ×0,8 pendant 10 min) |
| `salon` | Salon professionnel | tous | Prendre un stand (−0,4 M, attrait ×1,3 pendant 15 min) · Visiter seulement (+0,5 I) |
| `stagiaire` | Un stagiaire brillant | tous | L'embaucher (+1 I) · Le recommander ailleurs (réputation +2) |
| `subvention` | Subvention régionale | tous (ère 3) | Monter le dossier (−0,5 I, +2 M) · Pas le temps (rien) |
| `rachat` | Offre de rachat hostile | tous (ère 3) | Refuser poliment (réputation +2) · Négocier (+0,5 M, part détenue −2 %) |
| `viral` | Une vidéo devient virale | tous | En profiter (attrait ×2 pendant 5 min) |
| `fournisseur` | Fournisseur en faillite | tous | Changer en urgence (coûts unitaires ×1,2 pendant 10 min) · Racheter son stock (−0,4 M) |
| `canicule` | Canicule | boulangerie | Glaces en vitrine (+0,5 M) · Fermer l'après-midi (production ×0,7 pendant 10 min, réputation +2) |
| `guide` | Le guide gastronomique | boulangerie | Concourir (−0,3 M, 60 % : réputation +10 et attrait ×1,3 pendant 30 min) · Passer (rien) |
| `bug` | Bug critique en production | applis | Corriger tout de suite (−0,5 I) · Plus tard (fraîcheur de toutes les lignes −30 %) |
| `fuite` | Fuite de données | applis | Communiquer franchement (réputation −3) · Étouffer l'affaire (40 % : rien ; 60 % : réputation −15) |
| `hackathon` | Hackathon | applis | Participer (+1 I, −0,1 M) · Sponsoriser (−0,3 M, réputation +4) |
| `defile` | Invitation à un défilé | mode | Présenter une collection (−0,5 M, attrait ×1,6 pendant 15 min) · Y assister (+0,3 I) |
| `contrefacon` | Contrefaçons repérées | mode | Attaquer en justice (−0,5 M, réputation +3) · Laisser faire (attrait ×0,85 pendant 20 min) |
| `star` | Une star porte vos créations | mode | La remercier publiquement (attrait ×2 pendant 10 min) |

## 15. Journal (missions, dans l'ordre)

| n° | mission | récompense |
|---|---|---|
| 1 | Vendre vos premiers produits (10 ventes) | 10 € |
| 2 | Améliorer l'équipement d'une ligne | 10 € |
| 3 | Embaucher un artisan | 20 € |
| 4 | Gagner 100 € au total | 2 idées |
| 5 | Ajuster un prix | 30 € |
| 6 | Embaucher un chercheur | 3 idées |
| 7 | Acquérir une recherche | 50 € |
| 8 | Lancer une campagne de marketing | 50 € |
| 9 | Améliorer une recette | 100 € |
| 10 | Débloquer une deuxième ligne de produits | 5 idées |
| 11 | Atteindre 1 €/s de bénéfice | 200 € |
| 12 | Emménager dans le Petit atelier | 10 idées |
| 13 | Atteindre 60 de réputation | 500 € |
| 14 | Employer 10 personnes | 20 idées |
| 15 | Acquérir Bases de la gestion | 1 000 € |
| 16 | Gagner 10 000 € au total | 50 idées |
| 17 | Ouvrir une boutique en ville (ère 2) | 2 000 € |
| 18 | Embaucher un manager | 200 idées |
| 19 | Activer une automatisation | 5 000 € |
| 20 | Répondre à 3 événements | 300 idées |
| 21 | Emménager dans la Boutique en ville | 10 000 € |
| 22 | Atteindre 100 €/s de bénéfice | 500 idées |
| 23 | Contracter un emprunt | 20 000 € |
| 24 | Posséder 4 lignes de produits | 1 000 idées |
| 25 | Employer 50 personnes | 50 000 € |
| 26 | Acquérir Management | 2 000 idées |
| 27 | Gagner 1 000 000 € au total | 5 000 idées |
| 28 | Acquérir Structuration | 200 000 € |
| 29 | Devenir une PME (ère 3) | 10 000 idées |
| 30 | Réaliser une levée de fonds | 500 000 € |
| 31 | Racheter un concurrent | 30 000 idées |
| 32 | Atteindre une valorisation de 10 M€ | 1 000 000 € |
| 33 | Revendre votre entreprise | 2 renommée |
| 34 | Acheter un talent | 2 renommée |
| 35 | Atteindre l'ère 3 en moins de 3 h | 3 renommée |
| 36 | Fonder un Studio d'applis | 5 renommée |
| 37 | Revendre 5 entreprises | 10 renommée |
| 38 | Fonder un Atelier de mode | 10 renommée |
| 39 | Racheter les trois concurrents d'un secteur | 15 renommée |
| 40 | Gagner 1 milliard d'euros au total | 25 renommée |

Après la 40e : « Toutes les missions du jalon sont accomplies — de nouvelles arriveront avec l'ère Groupe. »

## 16. Succès (+1 % de recettes chacun)

| id | nom | condition |
|---|---|---|
| `premiere_vente` | Premier client | 1 vente |
| `ventes_1k` | Habitués | 1 000 ventes au total |
| `ventes_1m` | Production de masse | 1 000 000 ventes au total |
| `ventes_1g` | Industrie | 10⁹ ventes au total |
| `euros_1k` | Premier millier | 1 000 € gagnés au total |
| `euros_1m` | Millionnaire | 10⁶ € gagnés au total |
| `euros_1g` | Milliardaire | 10⁹ € gagnés au total |
| `euros_1t` | Fortune | 10¹² € gagnés au total |
| `equipe_10` | Une vraie équipe | 10 employés |
| `equipe_100` | Cent salariés | 100 employés |
| `equipe_500` | Grande entreprise | 500 employés |
| `reputation_90` | Adorée du public | réputation 90 |
| `reputation_100` | Légende locale | réputation 100 |
| `prix_max` | Produit de luxe | vendre au moins 1 u/s à 300 % du prix de référence ou plus |
| `prix_min` | Prix cassés | avoir une ligne à 25 % |
| `recherches_10` | Curieux | 10 recherches |
| `recherches_all` | Encyclopédie | toutes les recherches d'un secteur et communes |
| `qualite_20` | Excellence | une recette au niveau 20 |
| `equip_50` | Machine de guerre | un équipement au niveau 50 |
| `campagne_10` | Matraquage | une campagne au niveau 10 |
| `evenements_10` | Imperturbable | 10 événements résolus |
| `evenements_100` | Gestion de crise | 100 événements résolus |
| `sans_dette` | Prudent | atteindre l'ère 3 sans emprunt |
| `endette` | Effet de levier | avoir 4 emprunts en cours |
| `rachat_3` | Monopole | racheter les trois concurrents d'un secteur |
| `revente_1` | Serial entrepreneur | 1 revente |
| `revente_10` | Faiseur d'empires | 10 revente |
| `trois_secteurs` | Touche-à-tout | fonder une entreprise dans chaque secteur |
| `absence_8h` | Ça tourne tout seul | revenir après 8 h d'absence |
| `fraicheur` | Toujours à jour | applis : toutes les lignes au-dessus de 90 % de fraîcheur, avec au moins 3 lignes |
| `tendance` | Dans le vent | mode : vendre 10 000 unités d'un produit tendance pendant une saison |
| `boulanger` | Meilleur ouvrier | boulangerie : 6 lignes de produits |
