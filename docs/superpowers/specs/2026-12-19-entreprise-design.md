# Empire — simulation de création d'entreprise (conception)

## Intention

Un jeu où l'on vit l'ascension d'un entrepreneur : de la première fournée vendue depuis un garage jusqu'au conglomérat, puis à la dynastie. Il doit tenir des années, et sans fin si on ajoute du contenu. Il remplace entièrement le jeu de base spatiale (gardé dans l'historique git).

Le joueur revient quelques minutes plusieurs fois par jour ; l'entreprise tourne pendant son absence. Mais chaque visite propose de vraies décisions : prix, recrutements, recherche, financement, réponses aux événements, rachat de concurrents. Le jeu penche vers l'incrémental, avec une couche de gestion qui compte.

Choix validés par l'utilisateur : mélange incrémental + gestion, ères successives (garage → boutique → PME → groupe → multinationale → conglomérat → dynastie), marché avec concurrents, financement (emprunts, investisseurs, bourse), employés qui automatisent, revente de l'entreprise comme prestige, secteurs générés à l'infini après les ères écrites, rendu illustré (une rue / une ville qui se remplit de tes bâtiments). Base technique de l'ancien jeu conservée (grands nombres, sauvegarde, absence, joueur automatique d'équilibrage).

## Objectifs

- Une boucle courte satisfaisante (acheter, voir les chiffres monter) et une boucle longue (revendre, changer de secteur, débloquer des talents).
- Chaque ère ajoute un métier à gérer, jamais seulement des chiffres plus gros.
- Chaque secteur a sa propre mécanique (pas seulement d'autres noms).
- Du contenu ajoutable sous forme de données typées, sans toucher au moteur.
- Joli : une scène illustrée vivante, des chiffres lisibles.

## Non-objectifs et anti-objectifs

- Pas de serveur, pas de compte, pas de multijoueur : tout tourne dans le navigateur, sauvegarde locale + export.
- Pas de tableur : si l'écran principal ressemble à Excel, c'est raté.
- Pas de blocage possible : le fondateur travaille toujours, la trésorerie ne descend jamais sous zéro.
- Pas de punition hors ligne : l'absence ne fait jamais perdre d'argent.

## Approches envisagées

1. **Incrémental pur** (chiffres, achats, prestige) : simple à équilibrer, mais répétitif — c'est ce que l'utilisateur ne veut pas.
2. **Gestion pure** (tycoon détaillé, employés individuels, comptabilité) : profond mais long à chaque visite, et injouable sur des années sans automatisation.
3. **Mélange retenu** : économie incrémentale (production, équipements géométriques, prestige) pilotée par des décisions de gestion (prix contre demande, part de marché contre concurrents, dette et dilution), que l'on automatise progressivement avec des managers.

## Ce que décide la technique

Svelte 5 + TypeScript + Vite, `break_eternity.js` pour les nombres, moteur pur et immuable, contenu en données typées, Vitest, joueur automatique pour le rythme. On garde de l'ancien projet : `decimal`, `format`, `rng`, le principe de sauvegarde versionnée avec copie de secours, la simulation d'absence par pas, le store Svelte, la fenêtre de confirmation dans le jeu. Tout le reste est effacé.

## Le jeu en détail

### Ressources

- **Trésorerie (€)** — jamais négative.
- **Idées** — points de recherche produits par le fondateur et les chercheurs.
- **Réputation** (0–100) — monte quand la demande est servie et la qualité bonne, baisse en cas de ruptures et d'événements.
- **Renommée** — monnaie de prestige gagnée en revendant une entreprise.

### Une entreprise

On dirige une entreprise dans un **secteur** (Boulangerie au départ, Studio d'applis et Atelier de mode ensuite). Elle possède des **lignes de produits** ; chaque ligne a :

- des **artisans** affectés (production) ;
- un niveau d'**équipement** (multiplie la production ; coût géométrique) ;
- un niveau de **recette / qualité** (payé en idées ; augmente l'attrait) ;
- un **prix** réglé par le joueur, de 25 % à 400 % du prix de référence.

### Formules (par ligne i)

- Capacité : `cap = (fondateur_i + artisans_i × cadence_i) × (1 + 0,5 × équip_i) × 2^floor(équip_i / 10) × multProduction × efficacitéÉquipe`. Le fondateur produit 0,4 u/s sur la première ligne débloquée.
- Attrait : `A = (1 + 0,15 × qualité_i) × (1 + 0,25 × campagne) × (1 + 0,05 × commerciaux) × (0,5 + réputation/100) × modSecteur_i × multAttrait`.
- Part de marché : `part = A / (A + Σ forces des concurrents du secteur)`.
- Demande : `D = marché_i × zone × (1 / multPrix)^ε_i × part`.
- Ventes : `min(cap, D)` ; pas de stock.
- Recette : `ventes × prixRef × multPrix` ; coût : `ventes × coûtUnitaire`.
- Charges : salaires de tous les employés + loyer des locaux + intérêts.
- Bénéfice/s = Σ recettes − coûts − charges. La trésorerie ne descend pas sous 0 : si elle est à 0 et le bénéfice négatif, l'équipe tourne au prorata de ce qu'on peut payer (`efficacitéÉquipe`), le fondateur jamais.
- Réputation : tend vers `cible = 20 + 50 × tauxServi + 30 × min(1, qualitéMoyenne/10)` avec une constante de temps de 10 min.

Le prix est la décision centrale : trop bas, on vend tout mais à perte de marge ; trop haut, la demande s'effondre (élasticité ε). Quand la capacité dépasse la demande, baisser le prix ; sinon, le monter. Un manager « auto-prix » le fait à partir de l'ère 2.

### Équipe

Les employés occupent la capacité des **locaux**. Frais de recrutement croissants (`frais × 1,07^n`), salaire continu.

| rôle | effet | à partir de |
|---|---|---|
| Artisan | produit sur une ligne | ère 1 |
| Chercheur | 0,1 idée/s | ère 1 |
| Commercial | +5 % d'attrait sur toutes les lignes | ère 1 |
| Manager | prend en charge une automatisation | ère 2 |

Automatisations : auto-prix, auto-équipement, auto-recrutement, auto-recherche, auto-mises à jour (applis).

### Locaux

Un seul local à la fois, qu'on agrandit ; chacun est un bâtiment différent dans la scène.

### Ères (jalon 1 : 1 à 3)

| ère | nom | zone (marché ×) | ce qu'elle ajoute |
|---|---|---|---|
| 1 | Garage | Quartier ×1 | produits, prix, équipement, artisans, chercheurs, recherche |
| 2 | Boutique | Ville ×10 | managers et automatisations, événements, emprunts, campagnes plus hautes |
| 3 | PME | Région ×100 | investisseurs et dilution, rachat de concurrents, valorisation, revente |
| 4 | Groupe | Pays ×1 000 | plusieurs filiales de secteurs différents en même temps (jalon 2) |
| 5 | Multinationale | Monde ×10⁴ | carte des pays, devises, implantations (jalon 3) |
| 6 | Conglomérat | ×10⁵ | bourse, holdings, influence (jalon 4) |
| 7 | Dynastie | — | héritiers : un deuxième prestige au-dessus de la revente (jalon 5) |

Au-delà : secteurs et marchés générés (noms, paramètres et mécanique tirés d'une graine), pour que le jeu ne finisse jamais.

### Concurrents

Trois concurrents nommés par secteur, avec une force d'attrait multipliée par 3 à chaque ère. Les événements les font réagir (baisse de prix, campagne). En ère 3, on peut **racheter** un concurrent : il disparaît pour cette entreprise.

### Mécaniques de secteur

- **Boulangerie** : produits bon marché, gros volumes ; secteur d'apprentissage.
- **Studio d'applis** : coût unitaire presque nul, prix élevés ; chaque ligne perd de la **fraîcheur** (attrait ×0,2 à ×1, −1 % par 18 s) ; une mise à jour, payée en idées, la remet à 1.
- **Atelier de mode** : **saisons** de 15 min ; un produit débloqué est « tendance » (×2,5), un autre « démodé » (×0,6), tirés par la graine.

### Financement

- **Emprunts** (ère 2) : offres de 10 k€, 100 k€, 1 M€, 10 M€ ; intérêts continus ; remboursables à tout moment ; la dette réduit la valorisation.
- **Investisseurs** (ère 3) : trois levées (amorçage 10 %, série A 15 %, série B 20 %) ; argent = valorisation × part × 1,2 ; la part détenue baisse.
- **Valorisation** = `trésorerie − dette + 1 800 × max(0, bénéfice/s) × multiple d'ère (1 ; 1,5 ; 2)`.

### Revente (prestige)

À partir de l'ère 3, avec une valorisation ≥ 10 M€ : on revend. `renommée = floor(10 × (valorisation × part détenue / 10⁷)^0,4)`. On repart en ère 1 avec une nouvelle entreprise, en choisissant le secteur parmi ceux débloqués. Conservé : renommée, talents, journal, succès, statistiques. Bonus permanent : `+2 % de recettes par point de renommée gagné au total`, et des **talents** à acheter avec la renommée. Les secteurs se débloquent par la renommée totale (Studio d'applis à 10, Atelier de mode à 50).

### Événements (ère 2+)

Toutes les 4 à 8 min, une carte avec 2 ou 3 choix, qui expire au bout de 2 min sans effet. Effets : argent, idées, réputation, multiplicateurs temporaires, réactions des concurrents. Certains sont propres à un secteur ou à une ère.

### Journal et succès

Une mission à la fois qui guide jusqu'à la première revente ; des succès (+1 % de recettes chacun).

### Absence

Plafond 8 h (+4 h par niveau du talent Patience, 24 h avec la recherche « Gérant de confiance »), simulée par pas, résumé au retour. Pas d'événements hors ligne.

## Rendu

Une **scène de rue illustrée** occupe le haut de l'écran Entreprise : ton local (garage, atelier, boutique avec auvent, entrepôt, usine, siège) au centre, les vitrines des concurrents autour, des passants dont le nombre suit la demande, un ciel qui suit l'heure réelle (matin, jour, soir, nuit avec fenêtres allumées). Dessinée en SVG par le code, en aplats.

Dessous, les lignes de produits en cartes larges : production, demande, prix (curseur), marge, boutons d'achat ×1 / ×10 / Max. Onglets : Entreprise, Équipe, Recherche, Finances, Journal, Revente, Options.

Direction visuelle (à affiner à l'implémentation, compétence frontend-design) : thème clair et chaud de façade de rue (enduit, pavés, auvents rayés), une encre bleu nuit pour le texte, un vert « billet » pour l'argent qui pousse, un jaune doré d'accent ; titres dans une typo d'enseigne, chiffres en chiffres tabulaires. Mode sombre : la même rue la nuit. Utilisable sur téléphone.

## Laissé au constructeur

- Les valeurs exactes du contenu (fichier de contenu du jalon 1) sont des points de départ ; le joueur automatique les règle. Cibles : premier achat en moins de 30 s, première recherche en moins de 5 min, ère 2 entre 45 min et 2 h, ère 3 entre 3 h et 8 h, première revente entre 8 h et 48 h, jamais plus de 30 min sans mission accomplie avant l'ère 3.
- Le détail des illustrations.

## Décisions prises par Claude (à vérifier)

- Pas de stock : on ne produit que ce qui se vend (plus lisible, et évite un mécanisme d'entrepôt dès l'ère 1).
- Employés comptés par rôle, pas individuels (les « talents » nommés viendront avec l'ère Groupe).
- Un seul local à la fois.
- Le nom du jeu : « Empire ».
