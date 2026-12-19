# Empire — contenu du jalon 1 (boulangerie, étapes 1 à 3)

Points de départ réglés ensuite par le joueur automatique (voir la conception). Identifiants = ceux du code. Montants en euros.

## 1. Calendrier, départ, fondateur

- Partie commencée le **lundi 1er mars 2027**. Calendrier réel (mois de 28–31 jours, années bissextiles).
- Trésorerie de départ : **3 000 €**. Découvert autorisé : 500 € (étape 1), 3 000 € (étape 2), 15 000 € (étape 3). Agios : 12 %/an sur le solde négatif, comptés chaque jour.
- **Fondateur** : énergie 100 ; maximum 14 h de travail par jour ; compétences de départ pain 2, pâtisserie 1, vente 2, gestion 1. Chaque jour il répartit ses heures entre production, vente et gestion (répartition automatique proposée par défaut : la gestion due d'abord, puis la fournée — au moins la moitié des heures restantes si la journée dépasse 14 h —, puis la vente s'il n'y a pas de vendeur ; avec un vendeur présent, le fondateur aide au comptoir jusqu'à une journée de 8 h).
- Énergie, chaque jour : −4 par heure au-delà de 6 h ; +5 si 6 h ou moins ; +15 un jour sans travail ; −3 supplémentaires par jour à partir du 7e jour consécutif travaillé. Sous 30 : vitesse ×(0,6 + 0,4 × énergie/30). À 0 : burn-out, indisponible 7 jours, puis énergie 50.
- Expérience : 1 point par heure pratiquée dans une compétence ; niveau n → n+1 à `150 × n` points (fondateur) ou `400 × n` (employés) — réglé au simulateur : à 40/60, un employé atteignait le niveau 5 en 4 mois et la masse salariale explosait ; niveau maximum 5.

## 2. Journée

- Créneaux : **matin** 6 h–10 h (4 h), **midi** 11 h–14 h (3 h), **après-midi** 14 h–18 h (4 h), **soir** 18 h–20 h (2 h). On ouvre ou ferme chaque créneau, et chaque jour de la semaine.
- Clients d'un créneau fermé : 30 % reviennent sur un autre créneau ouvert du même jour, le reste est perdu.
- Étal au marché (étape 1) : mercredi et samedi, matin et midi seulement ; droit de place 25 € par jour de marché.
- Météo du jour (tirée chaque matin) : beau (×1), pluie (×0,85 visiteurs), canicule (juillet–août, ×0,9 visiteurs, pain ×0,8, sandwichs ×1,2), froid (décembre–février, ×0,9, viennoiseries ×1,1). Probabilité de pluie 30 %, canicule 15 % en été, froid 25 % en hiver.
- Saisons (multiplicateur de visiteurs par groupe) : juillet–août habitants ×0,75, étudiants ×0,2, familles ×0,9, actifs ×0,8 ; décembre ×1,25 pour tous ; septembre étudiants ×1,2.
- Bruit : chaque nombre de visiteurs × un tirage entre 0,9 et 1,1.

## 3. Ingrédients et fournisseurs

| id | ingrédient | unité | prix grossiste |
|---|---|---|---|
| `farine` | Farine | kg | 0,90 |
| `beurre` | Beurre | kg | 7,50 |
| `sucre` | Sucre | kg | 1,10 |
| `oeufs` | Œufs | pièce | 0,22 |
| `chocolat` | Chocolat | kg | 9,00 |
| `levure` | Levure | kg | 4,00 |
| `lait` | Lait | L | 0,95 |
| `creme` | Crème | L | 4,00 |
| `fruits` | Fruits | kg | 4,50 |
| `amandes` | Amandes | kg | 14,00 |
| `garniture` | Garniture de sandwich | portion | 0,90 |

| id | fournisseur | gamme | prix × | délai | minimum | ingrédients | étape |
|---|---|---|---|---|---|---|---|
| `supermarche` | Supermarché du coin | standard | 1,25 | 0 j (coûte 1 h au fondateur) | — | tous | 1 |
| `grossiste` | Grossiste Métro-Pro | standard | 1 | 2 j | 100 € | tous | 1 |
| `minoterie` | Minoterie Lebrun | bio | farine 1,60 €, levure 6 € | 3 j | 80 € | farine, levure | 2 |
| `cremerie` | Crémerie des Prés | premium | beurre 12 €, crème 6 €, lait 1,40 € | 2 j | 60 € | beurre, crème, lait | 2 |
| `chocolatier` | Cacao Fin | premium | chocolat 18 €, amandes 20 € | 4 j | 100 € | chocolat, amandes | 2 |

Gamme d'un produit = moyenne des gammes de ses ingrédients pondérée par leur coût ; facteur de qualité : standard 1, bio 1,15, premium 1,3.
Les ingrédients ne se périment pas, sauf crème, lait et fruits (7 jours ; 14 avec une chambre froide).

## 4. Produits

Minutes de travail données au niveau 3 ; temps réel `minutes × (1,3 − 0,1 × niveau) × réductions d'équipement`. « Four » = places de four par unité. Prix de référence = prix de marché moyen.

| id | produit | recette (par unité) | min | four | conserv. | prix réf. | métier | déblocage |
|---|---|---|---|---|---|---|---|---|
| `baguette` | Baguette | farine 0,25 ; levure 0,005 | 1,2 | 1 | 1 j | 1,20 | pain | départ |
| `campagne` | Pain de campagne | farine 0,5 ; levure 0,01 | 2 | 2 | 3 j | 3,80 | pain | départ |
| `croissant` | Croissant | farine 0,05 ; beurre 0,025 ; sucre 0,006 ; œufs 0,1 ; lait 0,02 ; levure 0,002 | 2,5 | 0,5 | 1 j | 1,30 | pâtisserie | départ |
| `cookie` | Cookie | farine 0,04 ; beurre 0,02 ; sucre 0,02 ; chocolat 0,015 ; œufs 0,1 | 1,5 | 0,3 | 4 j | 2,20 | pâtisserie | départ |
| `pain_choc` | Pain au chocolat | recette du croissant + chocolat 0,01 | 2,5 | 0,5 | 1 j | 1,45 | pâtisserie | formation `viennoiseries` |
| `tarte` | Tarte aux fruits (6 parts) | farine 0,2 ; beurre 0,1 ; sucre 0,1 ; œufs 2 ; fruits 0,4 ; crème 0,1 | 20 | 4 | 2 j | 19 | pâtisserie | formation `tartes` |
| `eclair` | Éclair | farine 0,03 ; beurre 0,02 ; œufs 0,6 ; crème 0,05 ; chocolat 0,01 ; sucre 0,01 | 6 | 0,4 | 1 j | 3,30 | pâtisserie | formation `choux` |
| `sandwich` | Sandwich | farine 0,12 ; levure 0,002 ; garniture 1 | 3 | 0,5 | 1 j | 4,80 | pain | étape 2 |
| `macarons` | Boîte de 6 macarons | amandes 0,06 ; sucre 0,08 ; œufs 0,5 | 12 | 0,5 | 5 j | 9,50 | pâtisserie | formation `macarons` |
| `gateau` | Gâteau de fête (8 parts) | farine 0,3 ; beurre 0,2 ; sucre 0,3 ; œufs 5 ; crème 0,4 ; chocolat 0,1 | 60 | 6 | 2 j | 38 | pâtisserie | formation `entremets` |
| `galette` | Galette des rois | farine 0,2 ; beurre 0,2 ; amandes 0,15 ; sucre 0,1 ; œufs 2 | 25 | 3 | 2 j | 22 | pâtisserie | formation `galettes`, vendue en janvier seulement |
| `plateau` | Plateau d'entreprise (20 mini-viennoiseries) | farine 0,5 ; beurre 0,3 ; sucre 0,1 ; œufs 2 ; chocolat 0,1 | 30 | 5 | 1 j | 32 | pâtisserie | étape 3, contrats seulement |

- Invendus de la veille : qualité ×0,7 par jour d'âge, vendus en premier.
- Électricité du four : 0,02 € par place de four utilisée.
- **Qualité** d'un produit : `(0,4 + 0,15 × niveau du fabricant) × facteur de gamme × facteur d'équipement × fraîcheur`. Niveau du fabricant : le meilleur niveau présent dans le métier du produit ; un travailleur de l'autre métier compte avec un niveau de moins (sauf trait Polyvalent). Affichage : `min(10, qualité × 6)` sur 10.

## 5. Formations (recettes)

Payées une fois ; le fondateur doit avoir le niveau requis en pâtisserie.

| id | formation | prix | niveau requis | débloque |
|---|---|---|---|---|
| `viennoiseries` | Viennoiseries | 150 | 1 | pain au chocolat |
| `tartes` | Tartes | 300 | 2 | tarte aux fruits |
| `choux` | Pâte à choux | 400 | 3 | éclair |
| `galettes` | Galettes | 250 | 2 | galette des rois |
| `macarons` | Macarons | 600 | 3 | macarons |
| `entremets` | Entremets | 900 | 4 | gâteau de fête (vente et commandes spéciales) |

## 6. Groupes de clients

Créneaux : part des visites du jour (matin, midi, après-midi, soir). Jours : lun → dim. α = poids de la qualité, β = sensibilité au prix, patience = attente tolérée avant de partir. Panier : produit — probabilité d'achat × quantité.

| id | groupe | créneaux | jours | α | β | patience | panier |
|---|---|---|---|---|---|---|---|
| `habitants` | Habitants | 0,5 · 0,15 · 0,15 · 0,2 | 1 · 1 · 1 · 1 · 1 · 1,3 · 1,2 | 1 | 2 | moyenne | baguette 0,8 × 1,5 ; campagne 0,15 ; croissant 0,2 × 2 ; pain_choc 0,15 × 2 ; cookie 0,05 ; tarte 0,02 ; eclair 0,03 ; galette 0,1 |
| `actifs` | Actifs pressés | 0,3 · 0,6 · 0,05 · 0,05 | 1 · 1 · 1 · 1 · 1 · 0,2 · 0 | 0,8 | 1,5 | faible | sandwich 0,6 ; baguette 0,2 ; cookie 0,3 ; croissant 0,2 ; pain_choc 0,15 ; eclair 0,1 |
| `familles` | Familles | 0,4 · 0,1 · 0,4 · 0,1 | 0,5 · 0,5 · 0,8 · 0,5 · 0,6 · 1,6 · 1,8 | 1 | 1,8 | moyenne | croissant 0,5 × 4 ; pain_choc 0,4 × 3 ; baguette 0,5 × 2 ; cookie 0,3 × 2 ; tarte 0,15 ; eclair 0,1 × 2 ; gateau 0,03 ; galette 0,3 |
| `gourmets` | Gourmets | 0,2 · 0,2 · 0,5 · 0,1 | 0,6 · 0,8 · 0,9 · 0,9 · 1 · 1,4 · 1,3 | 2,2 | 0,8 | grande | eclair 0,5 × 2 ; macarons 0,3 ; tarte 0,2 ; croissant 0,3 × 2 ; campagne 0,3 ; gateau 0,05 ; galette 0,2 |
| `etudiants` | Étudiants | 0,2 · 0,5 · 0,25 · 0,05 | 1 · 1 · 1 · 1 · 1 · 0,4 · 0,2 | 0,6 | 2,6 | moyenne | cookie 0,5 × 2 ; sandwich 0,4 ; pain_choc 0,3 ; croissant 0,2 |

Patience : faible = repart au-delà de 100 % de la capacité de service du créneau, moyenne 120 %, grande 150 %.

### Choix de la boutique

Pour chaque groupe, dans un quartier, chaque boutique b (la tienne et les concurrents) a un score :

`U_b = α × qualité_b − β × ln(indicePrix_b) + 1,5 × (réputation_b − 50) / 50 + marketing_b + 0,5 × fidélité_b`

et une option « ailleurs » de score 0. Part de la boutique : `exp(U_b) / (1 + Σ exp(U))`.
`qualité_b` et `indicePrix_b` (prix / prix de référence) sont des moyennes pondérées par le panier du groupe, sur les produits proposés ; un produit du panier non proposé compte qualité 0,3.

### Achats

Chaque client de la boutique parcourt son panier : il achète un produit avec la probabilité `p × (prix / référence)^(−0,8 × β)` (au plus 1), pour la quantité indiquée. Produit épuisé : 40 % prennent un autre produit du même métier encore disponible, sinon il repart sans (« rupture »).

### Satisfaction et réputation

Satisfaction d'un client : `70 + 50 × (qualité moyenne achetée − 0,85) − 25 si rupture − 20 s'il a attendu − 30 × max(0, indicePrix − 1,2)`, bornée 0–100. Réputation de départ 50 ; chaque jour avec au moins 10 clients, elle se rapproche de 5 % de la satisfaction moyenne du jour.
Fidélité (0–1) : +0,01 par jour où la satisfaction moyenne dépasse 70, −0,02 sous 50.

### Service

Capacité d'un créneau : `Σ vendeurs présents × 30 clients/h × heures du créneau × (0,8 + 0,1 × niveau) × caisse`. Le fondateur compte s'il a des heures de vente. Les clients au-delà de la capacité attendent (satisfaction −20) jusqu'au seuil de patience, puis repartent.

## 7. Quartiers

Visiteurs de base par jour (avant jour, créneau, saison, météo, bruit). Les quartiers de boutique ont été multipliés par 1,5 au simulateur (le marché ne change pas) : sans cela, une boutique bien tenue ne couvrait pas son loyer et ses salaires.

| id | quartier | habitants | actifs | familles | gourmets | étudiants | loyer/mois | pas-de-porte | concurrents |
|---|---|---|---|---|---|---|---|---|---|
| `marche` | Marché du centre (étal) | 90 | 0 | 40 | 15 | 0 | — | — | fournil_marche |
| `tilleuls` | Les Tilleuls (résidentiel) | 390 | 45 | 180 | 40 | 30 | 1 400 | 25 000 | martin |
| `centre` | Centre-ville | 300 | 330 | 180 | 120 | 90 | 3 200 | 60 000 | patisserie_marche, pains_co |
| `affaires` | Quartier d'affaires | 60 | 720 | 0 | 90 | 0 | 3 800 | 70 000 | pains_co, snack_express |
| `campus` | Campus | 120 | 60 | 0 | 0 | 630 | 1 600 | 30 000 | superette |
| `gare` | Gare | 150 | 390 | 90 | 45 | 180 | 3 000 | 55 000 | relais_gare, pains_co |

Ouvrir une boutique : pas-de-porte + dépôt de garantie (3 mois de loyer, rendu à la fermeture). Le loyer est dû le 1er de chaque mois.

## 8. Concurrents

| id | nom | style | qualité | indice de prix | réputation | métiers | ouverture |
|---|---|---|---|---|---|---|---|
| `fournil_marche` | Le Fournil du marché | artisan | 0,8 | 1 | 55 | pain, pâtisserie | marché, mercredi et samedi |
| `martin` | Boulangerie Martin | pas chère | 0,7 | 0,9 | 55 | pain, pâtisserie | 6 j/7 |
| `patisserie_marche` | Pâtisserie du Marché | haut de gamme | 1,1 | 1,35 | 65 | pâtisserie | 6 j/7 |
| `pains_co` | Pains & Co | chaîne | 0,75 | 0,95 | 50 | pain, pâtisserie | 7 j/7 |
| `snack_express` | Snack Express | snack | 0,6 | 0,85 | 45 | pain | lun–ven |
| `superette` | Supérette du campus | supermarché | 0,5 | 0,75 | 40 | pain, pâtisserie | 7 j/7 |
| `relais_gare` | Relais Gare | chaîne | 0,65 | 1,1 | 45 | pain, pâtisserie | 7 j/7 |

Un concurrent ne vend qu'à ses métiers (une pâtisserie n'attire pas les acheteurs de baguette). Chaque 1er du mois, il compare sa part de marché à celle du mois précédent : en baisse de plus de 10 %, il baisse son indice de prix de 0,05 (minimum 0,7) ou lance une promotion (indice −0,15 pendant 14 jours) ; en hausse, il remonte de 0,03 (maximum son indice de départ + 0,2). Si sa part reste sous 5 % trois mois de suite, il ferme (un concurrent fermé est remplacé 6 mois plus tard, 50 % de chances).

## 9. Équipe

### Métiers et salaires bruts mensuels (35 h) par niveau

| id | métier | N1 | N2 | N3 | N4 | N5 | étape |
|---|---|---|---|---|---|---|---|
| `boulanger` | Boulanger | 1 750 | 1 900 | 2 100 | 2 400 | 2 800 | 2 |
| `patissier` | Pâtissier | 1 800 | 2 000 | 2 200 | 2 500 | 2 900 | 2 |
| `vendeur` | Vendeur | 1 700 | 1 800 | 1 950 | 2 150 | 2 400 | 2 |
| `apprenti` | Apprenti | 900 | — | — | — | — | 2 |
| `livreur` | Livreur | 1 850 | 1 950 | 2 050 | 2 200 | 2 400 | 3 |
| `gerant` | Gérant | 2 900 | 3 300 | 3 800 | 4 400 | 5 000 | 3 |

- Charges patronales : +45 %. Coût compté chaque jour : `salaire × 1,45 / 30` (affiché par mois).
- 7 h par jour de présence, deux jours de repos par semaine (réglables, dimanche et lundi par défaut). Heures au-delà de 7 h : payées 25 % de plus, moral −2 par heure.
- Apprenti : produit dans les deux métiers au niveau 1, expérience ×2 ; après 12 mois, devient boulanger ou pâtissier niveau 2 (au choix).
- Période d'essai 30 jours : renvoi gratuit ; ensuite indemnité d'un mois de salaire brut.
- Vitesse : tirée entre 0,8 et 1,2 à la création du candidat.

### Traits (0 à 2 par personne)

| id | trait | effet |
|---|---|---|
| `matinal` | Matinal | production +10 % |
| `perfectionniste` | Perfectionniste | compte un niveau de plus pour la qualité, vitesse −10 % |
| `rapide` | Rapide | vitesse +15 % |
| `souriant` | Souriant | vendeur : satisfaction de ses clients +5 |
| `fiable` | Fiable | jamais malade, risque de démission ÷2 |
| `ambitieux` | Ambitieux | expérience ×1,5 ; demande une augmentation tous les 6 mois |
| `raleur` | Râleur | moral des collègues −0,2 par jour |
| `apprenant` | Apprenant | expérience ×2 |
| `polyvalent` | Polyvalent | pas de pénalité dans l'autre métier de production |
| `fragile` | Fragile | maladies ×2 |
| `loyal` | Loyal | moral jamais sous 40 |

### Moral, maladie, départs

- Moral de départ 70. Par jour : −2 par heure supplémentaire ; +0,5 sans heure supplémentaire (jusqu'à 80) ; −10 une fois quand une demande d'augmentation est refusée ; +8 quand elle est acceptée ; −0,2 par collègue râleur.
- Moral < 30 : vitesse ×0,8. Démission : probabilité par jour `max(0, (30 − moral) / 30) × 3 %`, avec un préavis de 14 jours.
- Maladie : 0,3 % par jour, durée 1 à 5 jours (salaire maintenu).
- En passant un niveau, l'employé demande le salaire de son nouveau niveau ; refuser coûte du moral.

### Candidats

4 candidats chaque lundi (à partir de l'étape 2), valables 7 jours. Métier tiré parmi ceux de l'étape ; niveau : 1 (40 %), 2 (35 %), 3 (20 %), 4 (5 %) ; 0 à 2 traits. Prénoms et noms tirés des listes du contenu (40 prénoms, 40 noms).

## 10. Équipement

| id | équipement | catégorie | prix | effet | étape |
|---|---|---|---|---|---|
| `four_domestique` | Four de cuisine | four | — | 150 places/jour | départ |
| `four_ventile` | Four ventilé pro | four | 2 500 | 600 places/jour | 1 |
| `four_sole` | Four à sole | four | 9 000 | 1 800 places/jour, qualité pain ×1,05 | 2 |
| `four_rotatif` | Four rotatif | four | 25 000 | 5 000 places/jour | 3 |
| `petrin` | Pétrin | pétrin | 1 800 | temps de travail pain ×0,85 | 1 |
| `petrin_batteur` | Pétrin-batteur | pétrin | 4 500 | temps pain ×0,85, pâtisserie ×0,9 | 2 |
| `laminoir` | Laminoir | laminoir | 3 500 | temps croissant, pain au chocolat, plateau ×0,75 | 2 |
| `vitrine` | Vitrine | vitrine | 1 200 | qualité perçue ×1,05 | 2 |
| `vitrine_froide` | Vitrine réfrigérée | vitrine | 4 000 | qualité perçue ×1,1 ; pâtisseries +1 jour de conservation | 2 |
| `chambre_froide` | Chambre froide | froid | 6 000 | +1 jour de conservation pour tout ; crème, lait, fruits 14 j | 2 |
| `caisse_rapide` | Caisse rapide | caisse | 900 | service ×1,2 | 2 |
| `logiciel` | Logiciel de caisse | logiciel | 800 | historique des ventes et plan de production suggéré | 2 |

Un seul équipement par catégorie (le nouveau remplace l'ancien, revendu 30 % de son prix). Un équipement s'installe dans une boutique (ou au laboratoire, étape 3).

## 11. Marketing

| id | action | prix | effet |
|---|---|---|---|
| `flyers` | Flyers | 80 | marketing +0,3 dans le quartier pendant 14 jours |
| `journal` | Annonce dans le journal local | 600 | +0,4 pendant 7 jours |
| `panneau` | Panneau publicitaire | 300 / mois | +0,2 tant qu'il est payé |
| `reseaux` | Réseaux sociaux | 1 h de gestion du fondateur par jour | +0,15 pour gourmets et étudiants tant qu'il est tenu |
| `degustation` | Dégustation gratuite | 30 produits offerts | réputation +3 |
| `fidelite` | Carte de fidélité | 200 puis 3 % du chiffre d'affaires | fidélité ×2 dans le score |

## 12. Étapes

- **Étape 2 « La boutique »** : choisir un quartier (§7), payer pas-de-porte + dépôt. Condition : avoir vendu sur au moins 10 jours de marché. L'étal s'arrête. La boutique est louée avec son fournil : elle a au moins un four ventilé pro (on garde le four de l'étal s'il est meilleur).
- **Étape 3 « La petite entreprise »** : « Créer une société » (1 500 €), condition : un premier exercice (365 jours de boutique), chiffre d'affaires ≥ 20 000 € sur le dernier mois complet et au moins 3 employés. Débloque : 2e et 3e boutiques, le **laboratoire central** (40 000 €, loyer 1 200 €/mois : la production se fait au laboratoire et doit être livrée, 1 livreur pour 2 boutiques ; sans livreur, une boutique n'est pas livrée), les **gérants** (une boutique où le fondateur ne travaille pas doit avoir un gérant ; il applique le plan suggéré, avec une erreur de ±(30 % − 5 % × niveau)), les contrats d'entreprise, les investisseurs.
- **Contrats d'entreprise** (étape 3) : chaque 1er du mois, 0 à 2 offres. Un contrat : client (hôtel, café, entreprise), produit, quantité par jour ouvré, prix unitaire (0,8 à 1 × référence), durée 3 mois, pénalité 2 × la valeur d'une livraison manquée. Exemples nommés : Hôtel Bellevue (croissants 60/jour), Café des Arts (cookies 40/jour), Cabinet Durand (plateaux 2/jour), Lycée Victor-Hugo (pains au chocolat 120/jour en période scolaire).

## 13. Argent

| id | financement | montant | taux annuel | durée | condition |
|---|---|---|---|---|---|
| `pret_honneur` | Prêt d'honneur | 8 000 | 0 % | 36 mois | étape 1, une fois |
| `pret_creation` | Prêt de création | jusqu'à 4 × la trésorerie au moment de la demande, 80 000 max | 4,5 % | 60 mois | au passage à l'étape 2 |
| `pret_equipement` | Prêt d'équipement | jusqu'à 30 000 | 5 % | 48 mois | étape 2+, résultat moyen des 3 derniers mois > 0 |
| `pret_developpement` | Prêt de développement | jusqu'à 200 000 | 5,5 % | 84 mois | étape 3, mensualité ≤ 30 % de la marge mensuelle moyenne |

- Mensualité d'annuité : `M = C × t / (1 − (1 + t)^−n)` avec t = taux/12 ; prélevée le 1er du mois.
- Assurance : 60 €/mois (étape 2), 150 €/mois par boutique (étape 3). Expert-comptable (optionnel, étape 2) : 150 €/mois, gestion du fondateur −3 h/semaine.
- Gestion administrative : `0,5 + 0,2 × employés` heures par jour, faite par le fondateur (heures de gestion) ou le comptable ; les heures non faites s'accumulent ; au-delà de 20 h en retard, amende de 300 € et retard remis à 0.
- Impôt sur les bénéfices : 25 % du résultat positif de l'année civile écoulée, le 1er janvier.
- Investisseurs (étape 3) : `valorisation = max(0, 36 × résultat mensuel moyen des 3 derniers mois) + trésorerie − dettes`. Business angel : 15 % de l'entreprise contre valorisation × 0,15 (condition valorisation ≥ 150 000) ; fonds régional : 25 % contre valorisation × 0,25 (condition valorisation ≥ 600 000, après l'angel). La part détenue servira à la revente (jalon 2).
- **Faillite** : 30 jours de suite sous le découvert autorisé → **procédure de sauvegarde** proposée : mensualités suspendues 6 mois puis majorées de 10 %, réputation −15, découvert remis à zéro par un apport de la banque égal au dépassement. Seconde fois → **liquidation** : la partie recommence à l'étape 1 avec 1 000 €, le fondateur garde ses compétences, et le succès « Phénix » devient accessible.

## 14. Événements

Un événement possible chaque matin (probabilité 12 %, au plus un tous les 4 jours ; étape 1 : seulement ceux marqués « 1 »). Choix avec leurs effets.

| id | titre | étape | choix |
|---|---|---|---|
| `commande_mariage` | Commande pour un mariage | 1 (gâteau requis) | Accepter : livrer 4 gâteaux dans 5 jours pour 300 € (pénalité 150 € et réputation −10 si non livrés) · Refuser |
| `voisine` | Votre voisine adore vos cookies | 1 | Lui en offrir (−5 cookies, réputation +2) · La remercier |
| `pluie_marche` | Orage annoncé sur le marché | 1 | Rester (visiteurs ×0,5 aujourd'hui) · Ne pas venir (jour de marché sauté, rien à payer) |
| `farine_promo` | Promotion du grossiste | 1 | Acheter 100 kg de farine à 0,60 €/kg (livrés dans 2 jours) · Passer |
| `critique` | Un critique gastronomique | 2 | L'accueillir comme les autres (réputation ± 10 selon la qualité moyenne : +10 si ≥ 7/10, −10 si < 5) · Lui offrir la dégustation (−40 €, ±10 calculé avec qualité +1) |
| `hygiene` | Inspection d'hygiène | 2 | Subir l'inspection (amende 500 € si pas de chambre froide et plus de 3 produits jetés hier, sinon rien) |
| `panne_four` | Panne du four | 2 | Réparation express (−600 €) · Attendre le technicien (capacité du four ×0,3 pendant 3 jours) |
| `greve` | Grève des transports | 2 | Subir (actifs ×0,5 pendant 3 jours) |
| `canicule` | Canicule | 2 (été) | Vendre des boissons fraîches (−150 €, +4 €/client du midi pendant 5 jours) · Ne rien faire |
| `fete_quartier` | Fête de quartier | 2 | Tenir un stand (−200 €, visiteurs ×1,5 samedi prochain, fondateur +4 h ce jour-là) · Passer |
| `promo_concurrent` | Un concurrent casse les prix | 2 | Suivre (tes prix ×0,9 pendant 14 jours) · Faire une dégustation (−30 produits, réputation +3) · Ignorer |
| `nouveau_concurrent` | Une chaîne ouvre près de chez vous | 2 | Subir (ajoute Pains & Co dans ton quartier s'il n'y est pas) |
| `travaux` | Travaux dans la rue | 2 | Demander une indemnité (+800 €, visiteurs ×0,7 pendant 14 jours) · Rien (visiteurs ×0,7 pendant 14 jours) |
| `vol` | Vol dans la caisse | 2 | Porter plainte (−la recette d'hier × 0,1) · Installer une caméra (−400 €, plus de vol) |
| `coupure` | Coupure de courant | 2 | Fermer l'après-midi (créneaux après-midi et soir fermés aujourd'hui) · Louer un groupe électrogène (−250 €) |
| `tournage` | Tournage d'un film | 2 | Accepter (+1 000 €, boutique fermée demain) · Refuser |
| `avis_negatif` | Un avis très négatif en ligne | 2 | Répondre poliment (réputation −2) · Ignorer (réputation −6) · Répondre sèchement (réputation −12) |
| `stagiaire` | Un stagiaire motivé | 2 | Le prendre 2 mois (vendeur niveau 1 gratuit pendant 60 jours) · Refuser |
| `augmentation_generale` | L'équipe demande une augmentation | 2 (≥ 4 employés) | Accorder 3 % (salaires ×1,03, moral +10) · Refuser (moral −15) · Prime unique (−150 € par employé, moral +5) |
| `flambee_farine` | La farine flambe | 2 | Subir (farine ×1,4 pendant 60 jours) · Acheter un stock de 500 kg au prix actuel |
| `salon` | Salon de la boulangerie | 2 | Y aller (−300 €, fondateur absent 2 jours, une formation à −50 %) · Passer |
| `influenceur` | Un influenceur veut venir | 2 | Accepter (−20 produits offerts, gourmets et étudiants ×1,4 pendant 10 jours) · Refuser |
| `appel_offres` | Appel d'offres de la mairie | 3 | Répondre (60 % : contrat de 6 mois, 200 baguettes/jour à 0,9 × référence) · Passer |
| `rachat_local` | Le local voisin est à vendre | 3 | Agrandir (−40 000 €, capacité de service ×1,5 dans cette boutique) · Passer |
| `debauchage` | Un concurrent débauche ton meilleur employé | 3 | Le retenir (+15 % de salaire) · Le laisser partir |

## 15. Journal (missions, dans l'ordre)

| n° | mission | récompense |
|---|---|---|
| 1 | Préparer votre première fournée (plan de production d'au moins 20 produits) | — |
| 2 | Vendre au marché pour la première fois | 50 € |
| 3 | Gagner de l'argent sur une journée de marché | — |
| 4 | Commander des ingrédients au grossiste | 30 € |
| 5 | Vendre 500 produits au total | 100 € |
| 6 | Apprendre une recette | — |
| 7 | Atteindre 60 de réputation | 100 € |
| 8 | Acheter un équipement | — |
| 9 | Réaliser 1 000 € de chiffre d'affaires sur un mois | 200 € |
| 10 | Mettre de côté 8 000 € (prêt compris) | — |
| 11 | Ouvrir votre boutique | 500 € |
| 12 | Embaucher votre premier employé | — |
| 13 | Passer un mois sans finir à découvert | 300 € |
| 14 | Atteindre un mois rentable | — |
| 15 | Monter un employé au niveau suivant | 200 € |
| 16 | Ouvrir 6 jours sur 7 | — |
| 17 | Proposer 6 produits différents | 300 € |
| 18 | Atteindre 70 de réputation | — |
| 19 | Réaliser 10 000 € de chiffre d'affaires sur un mois | 500 € |
| 20 | Avoir 3 employés | — |
| 21 | Atteindre 25 % de part de marché dans votre quartier | 500 € |
| 22 | Réaliser 20 000 € de chiffre d'affaires sur un mois | — |
| 23 | Créer votre société | 1 000 € |
| 24 | Ouvrir une deuxième boutique | — |
| 25 | Embaucher un gérant | 1 000 € |
| 26 | Ouvrir le laboratoire central | — |
| 27 | Signer un contrat d'entreprise | 2 000 € |
| 28 | Avoir 10 employés | — |
| 29 | Ouvrir une troisième boutique | 3 000 € |
| 30 | Réaliser 100 000 € de chiffre d'affaires sur un mois | — |
| 31 | Lever des fonds | — |
| 32 | Atteindre une valorisation de 1 000 000 € | 5 000 € |

Après la 32e : « Votre entreprise a tout d'une grande. La suite arrive avec l'étape Groupe. »

## 16. Succès

| id | nom | condition |
|---|---|---|
| `premiere_vente` | Premier client | 1 vente |
| `ventes_10k` | Pilier du quartier | 10 000 produits vendus |
| `ventes_100k` | Institution | 100 000 produits vendus |
| `zero_gaspi` | Zéro gaspi | une semaine (7 jours ouverts) sans produit jeté |
| `rupture` | Victime du succès | tout vendu avant midi un jour où 200 clients sont venus |
| `qualite_9` | Meilleur ouvrier | un produit à 9/10 de qualité |
| `reputation_90` | Adorée du quartier | réputation 90 |
| `burnout` | Il faut savoir s'arrêter | subir un burn-out |
| `repos` | Équilibre | un mois sans aucun jour à plus de 10 h de travail, avec une boutique ouverte |
| `equipe_soudee` | Équipe soudée | moyenne de moral ≥ 80 avec au moins 5 employés |
| `formateur` | Formateur | un apprenti devient boulanger ou pâtissier |
| `sans_dette` | Sans dette | atteindre l'étape 3 sans aucun prêt bancaire |
| `effet_levier` | Effet de levier | 3 prêts en cours |
| `phenix` | Phénix | atteindre l'étape 2 après une liquidation |
| `sauvetage` | Rescapé | sortir d'une procédure de sauvegarde |
| `noel` | Esprit de Noël | 5 000 € de chiffre d'affaires sur la semaine de Noël (18–24 décembre) |
| `galette` | Roi de la galette | vendre 300 galettes en un mois de janvier |
| `mariage` | Pièce montée | honorer une commande de mariage |
| `monopole` | Seul en ville | être le seul boulanger d'un quartier (concurrents fermés) |
| `trois_boutiques` | Petite chaîne | 3 boutiques ouvertes |
| `contrats_3` | Fournisseur officiel | 3 contrats d'entreprise en même temps |
| `chiffre_1m` | Million | 1 000 000 € de chiffre d'affaires au total |
| `annee` | Premier anniversaire | un an d'activité |
| `cinq_ans` | Cinq ans déjà | cinq ans d'activité |
| `premium` | Que du bon | tous les ingrédients en gamme bio ou premium pendant un mois |
| `defis_6` | Toujours plus | réussir 6 défis du mois |

## 17. Prénoms et noms

Prénoms : Léa, Hugo, Chloé, Lucas, Manon, Nathan, Emma, Louis, Camille, Jules, Inès, Gabriel, Sarah, Arthur, Jade, Raphaël, Lina, Adam, Zoé, Tom, Louise, Malik, Alice, Yanis, Clara, Noah, Anaïs, Sacha, Mila, Enzo, Rose, Théo, Nina, Samuel, Lucie, Mehdi, Julia, Antoine, Eva, Karim.
Noms : Martin, Bernard, Dubois, Thomas, Robert, Richard, Petit, Durand, Leroy, Moreau, Simon, Laurent, Lefebvre, Michel, Garcia, David, Bertrand, Roux, Vincent, Fournier, Morel, Girard, André, Mercier, Dupont, Lambert, Bonnet, François, Martinez, Legrand, Garnier, Faure, Rousseau, Blanc, Guerin, Muller, Henry, Roussel, Nicolas, Perrin.

## 18. Commandes de clients (anti-routine, générées)

À partir de l'étape 2, chaque matin, 15 % de chances d'une commande (au plus 3 en attente). Une commande : un client (prénom + nom, §17), un produit débloqué parmi ceux à forte valeur (tarte, gâteau, macarons, éclairs, galette en janvier, sinon croissants ou pains au chocolat en grande quantité), une quantité (tarte 1–4, gâteau 1–3, macarons 2–10, éclairs 6–24, viennoiseries 20–80), une date de retrait (2 à 6 jours plus tard), un prix proposé (1 à 1,3 × référence). On accepte ou refuse. Le jour du retrait, les produits sont pris dans le stock avant les clients ; s'ils manquent : réputation −5 et un avis négatif possible. Honorée : réputation +2. Un gâteau de mariage (§14) suit les mêmes règles.

## 19. Défis du mois (anti-routine, générés)

Chaque 1er du mois (dès le premier mois complet), un défi tiré parmi ces modèles, adapté à l'étape et aux produits débloqués, avec une récompense en argent ou en réputation :

| modèle | exemple | objectif | récompense |
|---|---|---|---|
| `volume` | « Vendre 600 croissants ce mois-ci » | 1,3 × les ventes du produit le mois dernier (au moins 100) | 15 × prix de référence × 10 |
| `nouveau` | « Faire découvrir les éclairs : en vendre 150 » | un produit vendu moins de 50 fois le mois dernier | réputation +5 |
| `gaspi` | « Moins de 3 % d'invendus jetés » | jetés / produits < 3 % | 300 € × étape |
| `qualite` | « Tenir 8/10 de qualité moyenne » | qualité moyenne vendue ≥ 8/10 | réputation +5 |
| `clientele` | « Attirer 400 gourmets » | 1,25 × les clients de ce groupe le mois dernier (au moins 100) | 400 € × étape |
| `equipe` | « Garder le moral de l'équipe au-dessus de 70 » | moral moyen ≥ 70 chaque jour (étape 2+) | 500 € × étape |
| `marge` | « Dégager 25 % de marge » | résultat / chiffre d'affaires ≥ 25 % | 600 € × étape |
| `ponctualite` | « Honorer toutes les commandes du mois » | au moins 3 commandes, aucune manquée (étape 2+) | réputation +5 |

Le défi en cours s'affiche dans le Journal avec sa progression ; réussi ou non, il est remplacé le 1er du mois suivant. Succès associé : `defis_6` « Toujours plus » — réussir 6 défis du mois.
