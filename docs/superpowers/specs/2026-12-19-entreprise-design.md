# Empire — simulation de création d'entreprise (conception)

## Intention

Un jeu de **gestion** où l'on crée et fait grandir une entreprise, décision après décision : d'un étal au marché jusqu'à un groupe, puis une carrière d'entrepreneur à travers plusieurs secteurs. Il doit pouvoir durer des années, et sans fin si on ajoute du contenu. Il remplace entièrement le jeu de base spatiale (gardé dans l'historique git).

Le temps avance **jour par jour, quand le joueur le décide**. Chaque journée est simulée en détail (production, clients, ventes, pertes, équipe, concurrents, trésorerie) et se résume en un rapport. Les erreurs coûtent : ruptures, invendus, démissions, découvert, jusqu'à la faillite.

Choix de l'utilisateur : plus gestion qu'incrémental ; avancer jour par jour manuellement ; employés individuels ; stock et fournisseurs ; clients par groupes ; concurrents pilotés par le jeu ; emprunts, découvert, investisseurs, faillite possible avec sauvetage ; croissance par décisions (deuxième boutique, emplacement, nouveaux produits, production centrale) ; carrière d'un secteur à l'autre ; rendu illustré (une rue, puis la carte de la ville) ; base technique de l'ancien jeu réutilisée là où elle sert.

## Objectifs

- Des décisions qui ont des conséquences visibles le lendemain, et des tendances visibles sur le mois.
- De la profondeur par systèmes qui s'influencent : prix ↔ clients ↔ réputation ↔ équipe ↔ trésorerie.
- Chaque étape de croissance ajoute un métier à gérer.
- Du contenu en données typées (produits, groupes de clients, quartiers, employés, événements, secteurs), ajoutable sans toucher au moteur.
- Lisible : comprendre en un coup d'œil pourquoi la journée a été bonne ou mauvaise.

## Non-objectifs et anti-objectifs

- Pas de temps réel ni de progression hors ligne : rien ne se passe quand on ne joue pas.
- Pas de serveur ni de compte : tout dans le navigateur, sauvegarde locale + export.
- Pas de tableur : chaque chiffre important a une explication en une phrase.
- Pas de micro-gestion obligatoire : tout ce qui se répète peut devenir une consigne permanente.
- Pas de hasard injuste : les mauvaises surprises s'annoncent ou se préviennent.

## Approches envisagées

1. **Incrémental** (le jeu du plan précédent) : refusé, l'utilisateur veut de la gestion.
2. **Gestion en temps réel avec pause** : vivant, mais l'utilisateur veut choisir quand le temps passe.
3. **Retenue : gestion au tour par tour, un tour = un jour**, avec des consignes permanentes et des raccourcis « jusqu'à lundi » / « jusqu'à la fin du mois » qui s'arrêtent à chaque décision nécessaire.

## Ce que décide la technique

Svelte 5 + TypeScript + Vite, Vitest. Moteur pur et déterministe : `resolveDay(state) → { state, report }`, hasard tiré d'une graine stockée dans la partie (même partie, mêmes choix → même résultat). Plus besoin de grands nombres ni de simulation d'absence : on retire `break_eternity.js` et on garde `rng`, la sauvegarde versionnée avec copie de secours, l'export/import, le stockage sûr et la fenêtre de confirmation dans le jeu.

## Le jeu

### Le tour

Le joueur prépare la journée (plan de production, prix, horaires, commandes, équipe), puis clique **Jour suivant**. Le moteur simule, dans l'ordre :

1. livraisons des fournisseurs arrivées ce matin ;
2. production : le plan est réalisé dans la limite des heures de travail, de la capacité du four et des ingrédients ;
3. ouverture : les clients de chaque groupe arrivent, choisissent entre toi et les concurrents, achètent ce qui leur plaît dans ce qui reste ;
4. fermeture : invendus vieillis d'un jour, produits périmés jetés ;
5. équipe : heures, fatigue, moral, expérience, éventuelles démissions ;
6. argent : recettes, ingrédients consommés, salaires et charges du jour ; le 1er du mois : loyers, mensualités, assurances ; le 1er janvier : impôt sur les bénéfices ;
7. concurrents : ajustements de prix, promotions, ouvertures, faillites ;
8. tirage d'un éventuel événement pour le lendemain matin.

Le **rapport du jour** dit : clients venus, ventes, chiffre d'affaires, marge, pertes, ruptures, clients partis à cause de la file, humeur de l'équipe, trésorerie, et les trois raisons principales du résultat. Un **rapport mensuel** donne le compte de résultat, la trésorerie et l'évolution des parts de marché.

Raccourcis : **Jusqu'à lundi**, **Jusqu'à la fin du mois**. Ils s'arrêtent sur un événement, une alerte (rupture d'ingrédient prévue, découvert, démission annoncée, fondateur épuisé) ou une mission accomplie.

### Le fondateur

Le joueur est aussi un travailleur : il choisit chaque jour son rôle (boulanger, vendeur, gestion) et ses heures. Il a une **énergie** (0–100) : longues journées et semaines sans repos la vident ; en dessous de 30, sa production baisse ; à 0, burn-out de 7 jours. Ses **compétences d'entrepreneur** (négociation, management, marketing, gestion) progressent en pratiquant et le suivent dans sa carrière.

### Production et stock

Chaque produit a une recette (ingrédients par unité, minutes de travail, place au four), une durée de conservation et un prix de référence. Le **plan de production** fixe les quantités du jour (par défaut, celles de la veille). Les invendus de la veille se vendent moins bien ; à la fin de leur durée de conservation, ils sont jetés (pertes affichées).

La **qualité** d'un produit vient du savoir-faire de qui le fabrique, de la gamme d'ingrédients (standard, bio, premium) et de l'équipement.

### Ingrédients et fournisseurs

Ingrédients en stock, commandés à des fournisseurs (prix, délai de livraison, gamme, minimum de commande). Commande ponctuelle ou **consigne de réassort** (« maintenir au moins X »). Une alerte prévient quand le stock ne suffira pas au plan de demain.

### Clients

Plusieurs **groupes de clients** (habitants, actifs, familles, gourmets, étudiants, entreprises), avec pour chacun : nombre par quartier, jours et heures de passage, sensibilité au prix, à la qualité, à l'attente, et un panier de produits préférés.

Chaque client choisit une boutique selon un score : qualité, prix par rapport à la référence, réputation, distance (quartier), fidélité. Il achète ensuite son panier dans ce qui reste ; s'il manque un produit, il en prend parfois un autre, sinon il repart déçu. Si la file est trop longue (pas assez de vendeurs), il part.

La **réputation** suit la satisfaction des clients (qualité, attente, ruptures, prix jugés justes), avec un bouche-à-oreille qui amène ou fait fuir des clients sur les semaines suivantes.

### Équipe

Des **employés individuels**, recrutés parmi des candidats renouvelés chaque semaine. Chacun a un nom, un métier, un niveau (1 à 5 étoiles), une vitesse, un salaire, un moral (0–100) et un ou deux traits (Matinal, Perfectionniste, Rapide, Souriant, Fiable, Ambitieux, Râleur, Apprenant…). Ils gagnent de l'expérience et montent de niveau, demandent des augmentations, se fatiguent avec les heures supplémentaires, peuvent tomber malades ou démissionner (avec préavis) si leur moral s'effondre. Contrat à 35 h par défaut, heures supplémentaires payées 25 % de plus. Charges patronales : 45 % du salaire brut.

### Boutique, horaires, équipement

Jours et horaires d'ouverture réglables. Équipements achetés ou améliorés : four (capacité), pétrin (minutes de travail économisées), vitrine (présentation, conservation), chambre froide (+1 jour de conservation), caisse (vitesse de service).

### Concurrents

Des boutiques concurrentes dans chaque quartier, avec leurs prix, leur qualité et leur style (pas chère, haut de gamme, chaîne, supermarché). Chaque mois elles ajustent leurs prix selon leurs ventes ; elles lancent des promotions, ouvrent près de chez toi, ou ferment quand elles perdent trop.

### Argent

- Trésorerie de départ : économies personnelles.
- **Découvert autorisé** avec agios ; au-delà, les paiements échouent.
- **Prêts** : prêt d'honneur sans intérêt au début ; prêts bancaires accordés selon les résultats des trois derniers mois ; mensualités.
- **Investisseurs** (étape 3) : de l'argent contre une part de l'entreprise.
- **Faillite** : après 30 jours au-delà du découvert autorisé, on propose une **procédure de sauvegarde** (dettes gelées 6 mois, plan de remboursement imposé, réputation en baisse). Un deuxième échec, c'est la liquidation : la carrière continue, mais cette entreprise est perdue.

### Étapes de l'entreprise (jalon 1 : boulangerie, étapes 1 à 3)

| étape | nom | ce qu'elle ajoute |
|---|---|---|
| 1 | Les débuts | cuisine chez soi + étal au marché deux jours par semaine ; recettes, prix, ingrédients, énergie du fondateur |
| 2 | La boutique | un local dans un quartier choisi, horaires, employés, équipement, fournisseurs, concurrents proches, prêts |
| 3 | La petite entreprise | jusqu'à 3 boutiques sur la carte, un laboratoire central qui livre les boutiques, des gérants qui appliquent tes consignes, des contrats avec des entreprises, investisseurs |
| 4 | Le groupe | filiales, plusieurs secteurs (jalon 2) |
| 5 | L'international | pays, devises (jalon 3) |
| 6 | Le conglomérat | bourse, rachats (jalon 4) |

**Carrière** (jalon 2) : vendre son entreprise et en fonder une autre dans un nouveau secteur (studio d'applis, atelier de mode, restaurant…), en gardant ses compétences d'entrepreneur, sa réputation personnelle et une partie de sa fortune. Au-delà des secteurs écrits, des secteurs générés à partir de briques (produits, clients, contraintes) pour que le jeu ne finisse jamais.

### Événements

Une carte le matin, avec 2 ou 3 choix et leurs conséquences annoncées quand elles sont certaines. Commandes spéciales (gâteau de mariage), inspection d'hygiène, panne de four, grève des transports, canicule, critique gastronomique, employé malade, offre d'un fournisseur, travaux dans la rue, fête de quartier…

### Contre la routine

Gérer une boutique a sa routine ; le jeu la rend automatisable (plan suggéré, réassort, gérants) et la casse par des sources de variété qui se renouvellent : événements, météo et saisons, concurrents qui réagissent, employés qui évoluent, **commandes de clients** à préparer pour une date, **défis du mois** générés, contrats d'entreprise. Chaque jalon ajoute des mécaniques, pas seulement des chiffres.

### Journal et succès

Une mission à la fois guide l'apprentissage puis la croissance ; des succès récompensent les exploits et les styles de jeu.

## Rendu

L'écran principal montre **la rue** (étape 1–2) puis **la carte de la ville** (étape 3) : ta boutique dessinée selon son équipement et sa vitrine, les concurrents autour, des passants plus ou moins nombreux selon la journée, le ciel selon la saison et la météo du jour. Dessous : la préparation de la journée (plan de production, prix, stocks), un gros bouton **Jour suivant**, et le rapport de la veille. Onglets : Journée, Produits, Stocks, Équipe, Boutique, Finances, Journal, Options.

Direction visuelle (à affiner avec la compétence frontend-design) : rue de petite ville, aplats chauds de façades et d'auvents, une encre bleu nuit pour le texte, un vert « billet » pour ce qui rapporte, un rouge brique pour les pertes ; une typographie d'enseigne pour les titres et des chiffres tabulaires. Mode sombre : la rue au soir. Utilisable sur téléphone.

## Laissé au constructeur

- Les valeurs du contenu (fichier de contenu du jalon 1) sont des points de départ réglés par un joueur automatique. Cibles : une première journée rentable dans la première semaine de jeu ; la boutique (étape 2) entre 1 et 3 mois de jeu ; l'étape 3 entre 1 et 2 ans de jeu ; un joueur raisonnable ne fait pas faillite, un joueur imprudent si ; chaque journée se résout en moins de 50 ms.
- Le détail des illustrations.

## Décisions prises par Claude (à vérifier)

- Raccourcis « jusqu'à lundi » et « jusqu'à la fin du mois », qui s'arrêtent sur toute décision à prendre.
- Le jalon 1 approfondit **un seul secteur** (boulangerie, étapes 1 à 3) ; la carrière et les autres secteurs arrivent au jalon 2.
- Calendrier réel (mois de 28 à 31 jours, jours de la semaine, saisons), partie commençant le lundi 1er mars 2027.
- Euros arrondis au centime ; pas de TVA ; impôt sur les bénéfices 25 % une fois par an.
- Le nom du jeu : « Empire ».
