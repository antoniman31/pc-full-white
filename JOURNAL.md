# PC Full White — Journal

L'histoire du projet et ses décisions. L'état actuel est dans `README.md` (et `SPEC.md` pour l'accessibilité et
Material 3), ce qui reste dans `RESTE-A-FAIRE.md`. Le détail de chaque changement est dans l'historique git et les PR ;
chaque lot s'ajoute ici en fin de fichier, sous `### Titre — jj/mm/aaaa`.

## Décisions prises (reprises de l'ancien TODO.md, octobre 2026)

- Le relevé (`scraper/`) tourne le 1er et le 15, lit plusieurs revendeurs par article et ne
  suit que ce qui a des sources : le rapport de chaque PR dit combien de prix ont réellement
  été vérifiés. Il s'identifie franchement et respecte `robots.txt` : un site qui bloque les
  robots n'est pas contourné. Les conditions d'usage de chaque revendeur n'ont pas été
  vérifiées une à une. Pas de [PriceBuddy](https://github.com/jez500/pricebuddy), de
  changedetection.io & co : ce sont des serveurs à héberger, qui ne nourrissent pas
  `prices.json`. PRICE-FINDER (revendeurs français) n'a pas de licence : son principe (chercher
  par nom puis valider la fiche) est repris, pas son code.
- Tests navigateur : **ajoutés le 21/10/2026** (axe-core, parcours clavier, cibles de 48 px,
  job CI `accessibilite`), à la demande d'Antoni et malgré la recommandation initiale. Ils
  coûtent `package.json`, un lockfile et Node dans un dépôt qui n'en avait pas.
- Pas de notifications push, pas de graphique d'historique plus riche : sur-ingénierie pour
  un site à usage personnel.

## Lots

### Prix cible — 16/11/2026

`target_price` (facultatif) sur un article de `data/prices.json` ; le rapport de chaque relevé dit l'écart, et « cible
atteinte » quand un prix vérifié passe dessous. Seul le GPU en a un (1 479 €, le plafond de la veille GPU). PR #80.

### Cases du workflow dans l'export ; PWA abandonnée — 16/11/2026

Les cases cochées du workflow de montage voyagent dans le fichier « Exporter » de Réglages et s'ajoutent à celles de
l'appareil à l'import, sans jamais en décocher. Une ligne affichée écrivait `false` pour chaque case : seules les vraies
coches comptent. La PWA installable est abandonnée (choix d'Antoni). PR #81.

### Règles communes et suivi unifié — 16/11/2026

`CLAUDE.md` créé, avec le bloc commun des 8 dépôts (décisions d'Antoni : fusion sur « go » seulement, noms de modèle
autorisés, zones tactiles de 48 px). `TODO.md` devient `RESTE-A-FAIRE.md` ; ses décisions passent ici.

### CI, trois niveaux — 16/11/2026

Bloc commun : règle « CI, trois niveaux » (rapide à chaque PR, lourd seulement si autre chose que des `.md` change, appareil réel). Ici, le job `accessibilite` (~390 tests navigateur) dépend d'un job `changements` et se saute sur une PR qui ne
touche que des `.md` ; `controles` tourne toujours. Sur `main`, tout tourne.

### Règles communes : trois changements — 21/11/2026

Bloc commun de `CLAUDE.md` mis à jour (décision d'Antoni) : deux règles en plus et une règle précisée, « Versions et API » (vérifier les
versions dans la doc officielle, signaler tout code déprécié) et « Contradiction » (signaler une demande qui contredit une
règle avant de l'appliquer) ; « Proposer d'abord » demande désormais un plan détaillé et des suggestions avant tout code, et un visuel (maquette HTML ou schéma ASCII) pour une fonctionnalité ou un design ; « les 8 dépôts » devient « tous les dépôts d'Antoni, existants et futurs », avec l'arrivée de game_timer.

### Règles communes : « Proposer d'abord » reformulée — 21/11/2026

Formulation d'Antoni : un plan détaillé (étapes, fichiers touchés, approche) et des suggestions d'amélioration avant tout changement, puis l'« ok » ; pour une fonctionnalité ou un design, proposer sans coder, avec questions et visuel (maquette HTML sans canvas ou schéma ASCII). Le bloc est identique dans tous les dépôts et dans le skill `regles-communes-depots`.

### Règles communes mises à jour — 21/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 98885d3), par la propagation automatique.

### Règles communes mises à jour — 21/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 400626b), par la propagation automatique.

### Règles communes mises à jour — 21/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 2005adb), par la propagation automatique.

### Couleurs en jetons — 24/11/2026

Audit de la règle commune « Design » : 6 couleurs étaient écrites dans les règles de `site/style.css` au lieu d'un jeton
(fin du dégradé de marque, ombre de la barre d'envoi, ombres de défilement du tableau, fond du schéma de flux d'air, voile
de la boîte de dialogue). Elles deviennent `--am31-blue-light`, `--elev-barre`, `--ombre-defilement`, `--fond-schema` et
`--voile`, avec les mêmes valeurs : rien ne change à l'écran. `tests/unit/couleurs.mjs` (dans `checks.yml`) refuse
désormais toute couleur hors d'une définition de jeton ; vu rouge sur l'ancien code (6 relevés), vert après.
Qualité : `logique.mjs` + `couleurs.mjs` 12/12, scraper OK, `check_prices.py` OK ; Playwright local 385 réussis,
1 échec (`onglets.spec.mjs`, swipe aux deux bouts, téléphone) qui échoue aussi sur le code d'avant, hors de ce lot.

### Messages d'erreur GitHub : dire quoi faire — 24/11/2026

Revue de la règle commune « Design » (un message d'erreur dit ce qui s'est passé et comment corriger). Les quatre messages
de `ghError` (token refusé, droits manquants, pas de réseau, autre réponse) disent maintenant l'action utile (« crée-en un
nouveau sur GitHub et colle-le ici »). `ghError` passe dans un bloc de logique pure, testé par `logique.mjs` : chaque cas a
la forme « constat : action » (vu échouer sur l'ancien texte). Qualité : 13 tests unitaires, `envoi` et `releve` (28 tests
navigateur) verts en local.

### Règles communes mises à jour — 25/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 864f26d), par la propagation automatique.

### Mention « Fait par AntoniMan31/Claude Code » et version — 25/11/2026

Règle commune « Interface » écrite le même jour (choix d'Antoni). Réglages se termine par une carte « À propos » : « Fait par
AntoniMan31/Claude Code », puis, au bouton « Voir la version », « … · version a1b2c3d du 25/11/2026 ». Le site est publié
depuis `main` sans étape de build : la version est le dernier commit qui touche `site/`, demandé à l'API publique de GitHub
sans token. D'abord lue à l'ouverture de Réglages, elle faisait tomber sept tests qui gardent la règle du site « aucune
requête vers GitHub avant un clic » ; choix d'Antoni : un bouton, la règle reste intacte. Réponse filtrée (identifiant
hexadécimal, date) ; en erreur : « version inconnue ». `ligneVersion` est dans la logique pure (date en heure de Paris : hiver,
été, nuit du changement d'heure, testés dans `tests/unit/logique.mjs`) ; deux tests navigateur dans `reglages.spec.mjs` (mention
sans requête, clic qui lit la version sans token, erreur), vus échouer avant le code (4 échecs). Qualité : 14 tests unitaires,
`check_prices.py` et scraper OK, Playwright 389 passés et 1 échec (« swipe entre onglets, aux deux bouts », téléphone), qui
échoue aussi sur le code d'avant dans le conteneur : sans rapport avec ce lot, la CI tranche.

### Signature : logo AM.31 aux couleurs du site — 25/11/2026

Suite de la mention du même jour (choix d'Antoni : variante C d'une maquette, centrée). La carte « À propos » de Réglages porte le logo AM.31
(34 px de haut), « Fait par AntoniMan31/Claude Code » (le nom en `--primary`) et, après le bouton « Voir la version », « version a1b2c3d ·
jj/mm/aaaa » (lue sur GitHub au clic seulement, sans token : la règle « aucune requête avant un clic » reste intacte). Le logo vient de trois
calques PNG (`site/logo/`, 16 Ko) que le CSS colore avec `--am31-blue` mêlé de noir ou de blanc. Un double clic (vrai bouton de 48 px) alterne
cette couleur et le bleu d'origine (`--logo-contour`, `--logo-remplissage`) ; rien n'est mémorisé, pas de lien GitHub (choix d'Antoni). Le double
appui se compte à la main (`estDoubleClic`, 350 ms) : `dblclick` n'existe pas au clavier. `ligneVersion` devient `versionTexte`. Contrôles vus
échouer sur le code d'avant : `tests/unit/logique.mjs` et `reglages.spec.mjs` (version, signature et logo). Qualité : 15 tests unitaires,
Playwright local 390 passés et 2 échecs au passage complet : « swipe entre onglets » (téléphone), qui échoue aussi sans ce lot, et « toute cible
interactive mesure au moins 48px » (bureau), vert à la relance seule (4 passés).

### Règles communes mises à jour — 25/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 8e4cde6), par la propagation automatique.

### Règles communes mises à jour — 03/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 456a10f), par la propagation automatique.

### Règles communes mises à jour — 03/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 563dd74), par la propagation automatique.

### Règles communes mises à jour — 03/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 3b64bd5), par la propagation automatique.

### Règles communes mises à jour — 03/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 654227d), par la propagation automatique.

### Bureau UTESPELARE à la place du KARLBY et des deux ALEX — 10/12/2026

Décision d'Antoni : un seul bureau IKEA UTESPELARE (160×80 cm, décor frêne/gris, hauteur réglable 68-78 cm, cadre métal, passe-câbles intégré, réf. 105.715.32, 219 € lus par la sonde du relevé le 10/12) remplace le plateau KARLBY, les caissons ALEX 1 et 2, la visserie et les cornières. Passe-câble Ø60, scie-cloche et foret sortent aussi du budget (le bureau a son passe-câbles ; à racheter si le bras ONKRON exige un trou). Effet : mobilier 2026 de 600,31 € à 477,00 €, reste à acheter de 5 236,02 € à 5 112,71 € (−123,31 €), marge sur la limite de 5 200 € de −36,02 € à +87,29 €.

- `data/prices.json` : article `bureau` ; récapitulatif, ordre d'achat, risques, points critiques et textes qui parlaient du KARLBY ou des ALEX (multiprise, support otuiaim, bras ONKRON) mis à jour ; dernier point de l'historique (08/12) recalculé comme le fait `scraper/changes.py`.
- `scraper/sources.json` : entrée `bureau` (IKEA, 1 source suffit) ; entrées KARLBY, ALEX 1 et 2, visserie, scie-cloche, foret et passe-câble retirées.
- Workflow phase 0 : étapes génériques (notice IKEA, hauteur, stabilité) ; les cases cochées de cette phase sont repérées par leur position, donc à revérifier.
- Perdus avec ce bureau : le rangement des caissons et 26 cm de plan de travail.

### Chaque prix dit s'il est vérifié — 10/12/2026

Constat d'Antoni : le relevé ne vérifie pas tous les prix. Mesuré sur 23 articles suivis (relevé à blanc du 10/12, sans SerpApi) : 11 confirmés par fiches directes, 1 à confirmer (RAM, 1 source sur 2), 6 sans fiche directe (recherches SerpApi seulement), 2 « produit modifié » jamais écrits (enceintes, chaise), 3 sans source (OS, outils de montage, support MSI). Le forfait SerpApi n'était pas le frein (21 recherches sur 40 le 08/12).

- Le relevé écrit `verif` (`date`, `etat`, `raison`) sur chaque article suivi ; `check_prices.py` en contrôle la forme ; le site l'affiche sous le prix et la raison dans la carte dépliée ; le résumé du relevé commence par « Articles non vérifiés ».
- Cause des deux articles jamais confirmés : le renommage de la chaise restait dans `data/changes.json` et remettait `product_changed` à chaque relevé. Retiré de `changes.json` ; le drapeau est retiré sur la chaise et les enceintes (le relevé à blanc lit alors les enceintes à 56,10 € au lieu de 46,71 €).
- Materiel.net passe en lien d'achat seulement (8 sources) : illisible depuis GitHub.
- Sans clé SerpApi, un article qu'on ne trouve que par recherche est dit « recherches désactivées », pas « sans source », et son état n'est pas écrasé.
- Corrigé en route : la mention de fraîcheur ne passait pas à la ligne et poussait le chevron hors de la carte à 360 px et texte à 200 % (test ajouté, vu échouer avant).
- Reste (PR suivante, avec Antoni) : sources pour boîtier, ventilos SIDE, G Pro 27Qi, lampe, velcro, clips, OS, support MSI, et deux articles précis à la place de « outils de montage ».

### Sources pour les prix non vérifiés — 10/12/2026

Suite de « Chaque prix dit s'il est vérifié » : recherche de fiches directes pour les articles sans confirmation possible (mode `--discover`, 46 recherches chez LDLC, Grosbill, Cybertek, Alternate, Rue du Commerce, Pixmania, Boulanger, Infomax). Résultat mesuré : 2 fiches valides, toutes deux chez Pixmania. LDLC, Grosbill et Infomax interdisent leurs pages de recherche par `robots.txt` (non contourné), Rue du Commerce ne répond pas, Boulanger renvoie une erreur HTTP.

- G Pro 27Qi : fiche Pixmania ajoutée (327,26 € lus, budget 296,53 €).
- Lampe : la fiche Pixmania (226,15 € pour 57,12 €) n'est pas retenue : hors de la plage du relevé (0,5 à 2 fois le prix actuel), elle ne confirmerait rien.
- OS (Windows 11 Pro, toutes offres, au moins cher — choix d'Antoni, même avec le risque de clés du marché gris) et support MSI : entrées de recherche SerpApi. Le budget compte l'OS à 10 € ; les offres de détail normales sont bien plus chères et seront écartées comme « hors plage ».
- Un test vérifie que tout article suivi a une fiche directe ou une recherche (seul `outils_montage` n'en a pas encore : deux produits à choisir).
- Non vérifiable ici : les recherches SerpApi (pas de clé dans ce conteneur) ; elles se jugent au prochain relevé.

### RAM CL30 blanche : le filtre de noms, et ce que les recherches renvoient — 10/12/2026

Antoni doit prendre la Vengeance RGB 32 Go DDR5-6000 **CL30 blanche** (CMH32GX5M2B6000C30W). Le relevé ne la confirmait pas (1 source sur 2 : Rue du Commerce, 802,74 € ; LDLC et Alternate en rupture, PCComponentes fermé aux robots).

- Constat sur le journal du relevé : Google Shopping (38 offres) et Amazon (54) étaient **toutes écartées par le nom**, pas par le stock. Le filtre voulait « 32 » comme mot entier alors que les titres écrivent « 32GB ».
- Filtre de la RAM élargi : « 32 go | 32go | 32gb | 32 gb », et la référence `c30w` prouve à la fois la couleur blanche et la latence CL30 ; exclusions ajoutées pour les kits de 64 Go (« 64gb », « 2x32 »). Test Python (vu échouer avant) : accepte les titres réels, refuse la version noire (référence …C30 sans W), le CL36, la couleur absente et les kits 64 Go. Requête de recherche : référence exacte ajoutée.
- Essai du relevé lancé sur la branche (run 48513711477, rien fusionné) : **toujours 0 offre retenue** sur 31 (Shopping) et 46 (Amazon). Les titres de ces moteurs omettent CL30 et la couleur (« Up to 6000MHz », « Vengeance RGB DDR5 32 Go 6000 MHz ») : on ne peut pas savoir si c'est la blanche CL30 ; le filtre les refuse à raison. Offres vues, non confirmables : 667,31 € (titre tronqué), 684,25 € (Amazon, sans RGB dans le titre), 702,49 €, 705 € (référence C36W : mauvaise latence).
- Seule voie de confirmation automatique : les fiches directes qui donnent le nom complet (LDLC, Alternate) quand elles seront de nouveau en stock.
- Essai en **CL38** (demande d'Antoni, run 48514233306, branche d'essai, 2 recherches) : 0 offre retenue sur 39 (Shopping) et 51 (Amazon) ; aucun titre ne mentionne CL38. La ligne « Vengeance RGB RS » (549,99 € sur Amazon) est une autre gamme, non retenue. Seule alternative de latence réellement vue : CL36 blanche (CMH32GX5M2B6000C36W), 705 € sur Google Shopping.
- Recherche de la référence exacte **CMH32GX5M2D6000Z38W** (demande d'Antoni, run 48516675952, branche d'essai, 2 recherches) : 1 offre sur Amazon.fr à **720,00 €** (fiche B0H9YNXFG6, titre contenant la référence) ; Google Shopping n'en retient aucune sur 40 (aucun titre ne contient la référence ; Kingston FURY et Vengeance CL30 sans référence écartés) ; Rue du Commerce vend une CL30 (produit différent). Une seule source : « à confirmer », rien d'écrit.

### RAM remplacée par la CL38 CMH32GX5M2D6000Z38W — 10/12/2026

Décision d'Antoni (10/12/2026), après la recherche ci-dessus : la Vengeance RGB CL30 (802,74 € chez Rue du Commerce, seule offre vue) est remplacée par la **CMH32GX5M2D6000Z38W** (CL38), 720,00 € chez Amazon.fr, seule offre vue elle aussi. Antoni cherche d'autres sources de son côté.

- `data/prices.json` : modèle, prix (720 €) et offre Amazon.fr ; les anciennes offres (fiches CL30) sont retirées. Reste à acheter de 5 119,31 € à 5 169,47 € ; marge sur la limite de 5 200 € de 80,69 € à 30,53 €. État de vérification : « à confirmer » (1 source sur 2).
- `scraper/sources.json` : la RAM ne se confirme que si le titre contient la référence (les titres de Google Shopping et d'Amazon ne disent pas la latence) ; les anciennes sources directes (CL30) sont retirées ; requête = la référence.
- Test Python (vu échouer avant) : accepte les titres avec la référence, refuse la CL30, la CL36, une autre marque et un kit de 64 Go. Il remplace le test du filtre CL30 élargi, devenu sans objet (le filtre CL30 élargi de cette PR est retiré).
- Hypothèse à vérifier sur la fiche : « W » à la fin de la référence = blanc, selon la nomenclature Corsair ; la fiche Amazon ne le dit pas dans son titre.

### Descriptifs des produits remis à jour — 10/12/2026

Audit des textes de `data/prices.json` face aux fiches des revendeurs (31 pages lues) : plusieurs textes écrits en octobre ne disaient plus la même chose que les cartes.

- Checklist des phases 0 et 1 : tous les prix retirés des textes (ils vieillissaient et les cartes affichent déjà le prix à jour). La RAM y est la CL38 `CMH32GX5M2D6000Z38W`, l'étape du BIOS dit CL38.
- Carte mère : le nom complet est « ASUS ROG **STRIX** B850-A GAMING WIFI7 NEO » (carte, liste RGB, 3 étapes). Alim : « 80+ Gold · Cybenetics Gold » (décision d'Antoni, je n'ai pas pu départager les deux mentions) ; la note « + 4,99 € de port » est retirée.
- Bras ONKRON : « 10 kg max par écran » (la fiche ONKRON), au lieu de 6,5 kg. Écran A24i : « 100 Hz · 6 ms » comme chez les revendeurs, au lieu de 144 Hz · 1 ms, dans les caractéristiques et les 3 étapes qui le répétaient. Si la fiche Xiaomi dit autre chose, c'est à corriger.
- OS : « Windows 11 Pro OEM » sans vendeur, étape « Garder la facture d'achat ». Notes : veille GPU à 1 699,99 €, alternatives GPU sans prix, note de la RAM sans l'historique CL30, note des enceintes sans le texte coupé.
- Velcro : le descriptif reste « One-Wrap blanc 10 mm × 5 m » (choix d'Antoni) ; la recherche du relevé, qui cherchait un scratch AIRUEEK 20 mm, cherche maintenant ce produit. Test Python vu échouer avant le changement.
- Aucun total ne change (reste à acheter 5 169,47 €).

### Fiches techniques complètes lues par le relevé — 10/12/2026

Demande d'Antoni : « le plus de trucs possible » sur chaque produit (fréquences, latence…), en reprenant les fiches des revendeurs. Première étape, les données ; le nouveau design des cartes vient dans une PR séparée (maquette « mix B/C » validée).

- `scraper/specs.py` lit le tableau de caractéristiques de la fiche LDLC **en français** (`https://www.ldlc.com/fiche/PB….html`, déduite de la source LDLC en anglais d'un article, ou fixée par `fiche_url` dans `sources.json`). Une requête de plus par article, avec la même politesse que le reste du relevé. La fiche n'est gardée que si sa désignation satisfait les motifs `match` de l'article : une variante ou une autre couleur donne « non lue », jamais une fiche fausse.
- Le relevé écrit `fiche` ({source, url, date, groupes}) sur l'article ; une fiche illisible un jour ne remplace pas celle du passage précédent. Un passage limité (`--only`) ou un essai à blanc ne lit ni n'écrit rien. Le rapport dit combien de fiches sont lues et lesquelles ne le sont pas. Nouvelle option `--fiches` : lit seulement les fiches et les écrit, sans toucher aux prix (c'est elle qui a rempli les données de cette PR).
- `check_prices.py` vérifie la forme de `fiche` (adresse https, date ISO, couples [libellé, valeur] de 400 caractères au plus).
- Site : sous les caractéristiques, un pli « Fiche technique complète · N lignes », fermé par défaut, groupes lisibles, source et date ; texte échappé, lien repris seulement en https. Sans fiche : « Fiche technique non lue » et un lien vers la page d'une boutique.
- Couverture mesurée aujourd'hui : **8 articles sur 29 ont leur fiche** (CPU, SSD, GPU, boîtier, alim, AIO, ventilos BOTTOM et REAR). Les autres sont « non lus » : LDLC interdit la recherche aux robots (`robots.txt`), et ne vend pas la RAM CMH32GX5M2D6000Z38W, la carte mère STRIX B850-A NEO ni l'écran A24i. Les fiches des autres revendeurs ont chacune une mise en page différente (PC&Co en a une lisible pour la carte mère, mais il faudrait un lecteur par site).
- Pas encore fait : la ligne courte du modèle générée depuis la fiche, l'alerte « description à vérifier » (nombre + unité absent de la fiche) et les produits déjà achetés. Ils arrivent avec le nouveau design (PR suivante).

### Nouveau corps de carte (mix B/C) — 10/12/2026

Maquette choisie par Antoni : le meilleur de B (chiffres clés, sections repliables) et de C (comparaison des prix).

- Trois tuiles de chiffres clés par type de produit, tirées de la fiche technique (CPU : cœurs/threads, boost, TDP ; SSD : capacité, lecture, écriture ; GPU : mémoire, boost, consommation ; boîtier, alim, AIO et ventilos aussi). Quand elles existent, elles remplacent les pastilles de la ligne courte ; sans fiche, rien ne change.
- « Où acheter » : le moins cher en tête, en bloc « Meilleur prix » ; les autres avec une barre proportionnelle et l'écart en euros ; trois offres visibles, les suivantes derrière « Voir les N autres » (un `<details>` natif, sans script).
- « Mon installation » : un champ `usage` par article, que le relevé ne touche jamais. J'y ai déplacé les annotations qu'Antoni avait écrites dans le modèle (slot M.2_1 du SSD, GPU horizontal sans stand, câble 12V-2x6 natif, CHA_FAN et ARGB des trois ventilos, support MSI fixé sous le plateau). `check_prices.py` vérifie que c'est un texte de 300 caractères au plus.
- Alerte « description à vérifier » : chaque nombre suivi d'une unité (Hz, W, mm, Mo/s…) écrit dans le modèle ou les caractéristiques doit se retrouver dans une ligne de la fiche. Sur les données d'aujourd'hui : aucun faux positif sur les 8 fiches lues. Elle ne peut pas juger les articles sans fiche (21 sur 29), dont l'A24i.
- Sur grand écran (840 px et plus), la carte ouverte passe en deux colonnes : prix et achat à gauche, fiche et installation à droite.
- **Pas fait, volontairement** : la ligne courte du modèle n'est pas générée depuis la fiche. Elle demande un gabarit par type de produit et n'aurait servi que pour 8 articles ; les tuiles couvrent déjà l'essentiel du besoin. À reprendre si Antoni y tient.

### Velcro saisi, support MSI référencé, RAM CL38 toujours à une source — 10/12/2026

- Velcro One-Wrap blanc 10 mm × 5 m : prix saisi à la main à 7,77 € (Kabelbinders.com, une seule source, donc « à reconfirmer »). Le reste à acheter passe de 5 169,47 € à 5 162,35 € (marge 37,65 €).
- Support MSI : Antoni a donné la fiche Amazon B0CXY4NBK6, notée dans le modèle. Le prix reste à 18 € : la fiche n'est pas lisible par le relevé (Amazon interdit la lecture directe) et la seule offre lue est à 33,99 €. À corriger dès qu'Antoni lit le prix sur la page.
- RAM CL38 : essai ciblé sur la référence exacte, 4 recherches SerpApi. Google Shopping ne renvoie aucune offre portant la référence (titres tronqués), Amazon seul répond (720 €). Pas de second vendeur trouvé.
- Outils de montage : aucun produit validé, l'article reste à 30 € estimés.

### Support MSI saisi à 22,14 € — 10/12/2026

- Antoni a envoyé une capture de la fiche Amazon B0CXY4NBK6, version blanche : 22,14 €, en stock, Prime. Prix saisi à la main (le relevé ne lit pas Amazon et ne l'écrasera pas). Reste à acheter : 5 162,35 € → 5 166,49 € (+4,14 €), marge 33,51 € sous 5 200 €.
- L'offre à 33,99 € (vendeur tiers vu par Google Shopping) est retirée de la fiche : elle ne correspond pas au produit de la capture et faussait « Meilleur prix ». Le relevé peut la reproposer, sans jamais l'appliquer.

### Fiches techniques de 5 articles de plus, A24i corrigé — 10/12/2026

- Lecteurs ajoutés dans `scraper/specs.py` : Rue du Commerce (même gabarit que LDLC), mi.com (constructeur Xiaomi, deux gabarits de page) et PC&Co (liste de définitions). Chacun est testé sur un extrait réel de page enregistré.
- Fiches lues : carte mère (PC&Co, 91 lignes), G Pro 27Qi (26 lignes) et A24i (18 lignes) sur mi.com, enceintes Z207 (9 lignes) sur Rue du Commerce. Le disque dur a sa fiche saisie à la main d'après la fiche technique Seagate (PDF officiel) : le relevé ne la touche pas. En tout, 13 articles sur 29 ont une fiche.
- Le nom du produit, pour vérifier qu'une fiche est la bonne, ne vient plus que des libellés « Désignation » et « Modèle » exacts : PC&Co a une ligne « Modèle de contrôleur WLAN » qui faisait refuser la fiche de la carte mère.
- A24i : Xiaomi publie 144 Hz et 6 ms pour l'A24i 2026. Mon « 100 Hz » du même jour venait de revendeurs qui vendent l'ancien modèle ; corrigé dans la carte et les deux étapes du workflow. Les sources de prix de cet article décrivent l'ancien modèle : décision à prendre par Antoni.
- Alerte « description à vérifier » : « 15,0 mm » vaut « 15 mm » et « 512 Mbit » vaut « 64 Mo », ce qui évite deux fausses alertes sur le disque dur et le BIOS de la carte mère. Trois chiffres clés ajoutés pour la carte mère, le disque dur et les deux écrans.
- Pas lues : RAM CL38 (Corsair répond 403), ventilos SIDE (page LDLC d'un produit voisin), bras ONKRON, support MSI, OS, outils de montage.

### Fiches de 7 articles de plus, dont 5 saisies à la main — 10/12/2026

- Ventilos SIDE : fiche LDLC du P12 Pro Reverse A-RGB (19 lignes). LDLC ne montre que la variante noire dans son titre : la source le dit, à confirmer pour le blanc. Pas de `fiche_url` dans `sources.json` : la garde « blanc » du relevé refuserait cette fiche et la remplacerait par rien.
- Clavier Aula F108 Pro : fiche saisie d'après la page Epomaker, qui est un revendeur partenaire et vend le modèle ANSI QWERTY (le tien est AZERTY). Poids, batterie 8000 mAh, latences, fréquence d'interrogation et switch Reaper (45 gf) y sont. Le switch du tien n'est pas connu : la fiche le présente comme l'un des trois proposés.
- Nouveau champ `"manuelle": true` sur une fiche : le site écrit « Fiche saisie à la main le … » au lieu de « lue le … », et `check_prices.py` n'exige plus d'adresse (si elle existe, elle reste en https). Ce champ sert aux articles qui n'ont aucune page à lire : OS, outils de montage, velcro, clips (intitulé du produit seulement), bras ONKRON (consensus des revendeurs, dont les pages sont fermées aux robots).
- Bras ONKRON : j'avais écrit « 10 kg max par écran » le 10/12 (#111) sans source. Les vendeurs donnent 8 kg au total, 8 kg par écran ou 16 kg au total : la charge est maintenant « à confirmer » dans la note, le type et la fiche.
- Casque, souris, RAM : pas de fiche. SteelSeries n'a pas de tableau sur ses pages, Corsair répond 403, Currys et Newegg bloquent les robots, TechPowerUp demande un test anti-robot (non contourné). Les chiffres des extraits de recherche se contredisent (garantie 1 ou 2 ans, batterie 80 ou 200 h selon la génération) : rien n'est écrit tant qu'Antoni n'a pas collé la fiche.
- Tests : `test_check_prices_fiche_saisie_a_la_main_avec_ou_sans_adresse` (Python, vu échouer avant) et « une fiche saisie à la main le dit » (navigateur, vu échouer avant).


### Heure de Paris partout — 21/12/2026

Audit du 21/12/2026 : « aujourd'hui » (date d'achat, noms des exports, âge des prix) suivait le fuseau de l'appareil, l'heure du dernier relevé aussi, et la branche d'envoi portait l'heure UTC. Tout passe par `todayISO`, `horodatageParis` et `joursDepuis` (heure de Paris, jours de calendrier) dans `site/app.js`. L'âge du relevé compte désormais des jours de calendrier : un relevé d'hier soir est « hier » dès le matin.

Tests : 3 de plus dans `tests/unit/logique.mjs` (changements d'heure du 28/03 et du 31/10/2027, aucune date formatée sans le fuseau), vus échouer sur l'ancien code ; joués aussi en New York et Tokyo.

### Version publiée sans interroger GitHub — 21/12/2026

La page allait chercher la version dans l'API de GitHub, au clic sur « Voir la version » ; la règle commune « Interface » dit « aucune requête réseau ». GitHub Pages remplit maintenant `site/version.json` à la publication (commit et date), la page le lit chez elle et l'affiche d'office : le bouton disparaît. Pour cela `.nojekyll` est retiré et `_config.yml` coupe les trois extensions de GitHub qui transformeraient les `.md` en pages.

Vérifié par une construction Jekyll locale : `version.json` rempli, tous les autres fichiers publiés identiques ; seuls `.claude`, `.github`, `.gitignore` et `_config.yml` ne sont plus en ligne. Les extensions coupées n'étaient pas installées localement : leur coupure suit la documentation, à confirmer sur le site publié. En local, sans Jekyll, la page dit « version inconnue ».

### Plus aucun style en ligne — 21/12/2026

La politique de sécurité autorisait encore `style-src 'unsafe-inline'`. Tous les `style="…"` d'`index.html` et de `app.js` sont passés en classes de `site/style.css`, et les largeurs calculées (barres) sont posées par le script (`data-largeur`, fonction `poser`). La politique est maintenant `style-src 'self'`.

Rendu identique : style calculé de chaque élément comparé avant et après sur les 9 écrans et 3 largeurs, 190 474 éléments, aucun écart. `csp.spec.mjs` exige l'absence d'`unsafe-inline` et vérifie que chaque barre a sa largeur ; vu échouer sur l'ancien code. Les tests à texte agrandi posent la taille par le script : la politique refuse leur balise `<style>`.

Relevé au passage : avec le Chromium complet (pas celui, sans fenêtre, de la CI), le test « aux deux bouts du groupe, rien ne se passe » échoue, sur l'ancien code aussi : le glissement vers la droite revient à l'onglet précédent de l'historique, sans doute par le « Retour » au glissement du navigateur. À regarder sur le S26.

### Bord à bord et rail en paysage — 21/12/2026

La page prend tout l'écran (`viewport-fit=cover`) et réserve ce que le système recouvre : caméra sur les côtés en paysage, barre de gestes en bas. Quatre jetons `--sur-haut`, `--sur-droite`, `--sur-bas`, `--sur-gauche` et `--bas-barre` servent à la barre du haut, à la navigation, à la barre d'envoi, au message et au schéma plein écran. Sans encoche, le rendu ne change pas (comparaison des styles calculés).

Défaut trouvé par le nouveau test et corrigé : téléphone en paysage, « Réglages » tombait sous le bord de l'écran (400 à 464 px pour 412 px de haut). Sous 500 px de haut, le rail se resserre, et il défile s'il manque encore de la place.

Test : `tests/zones-sures.spec.mjs`, encoches simulées par Chromium, vu échouer sur l'ancien code. Le vrai rendu reste à regarder sur le S26.

### Boutons radio au clavier — 21/12/2026

Thème et vue de l'historique : les flèches passent d'un choix à l'autre et l'appliquent, Tab n'entre que sur le choix coché (motif « radio group » de l'ARIA). Avant, un lecteur d'écran annonçait des boutons radio qui n'en avaient pas les touches.

Test : `a11y.spec.mjs`, « les boutons radio répondent aux flèches… », vu échouer sur l'ancien code.

### Espacements en jetons — 21/12/2026

Marges, espacements intérieurs et écarts de `style.css` passent par 21 jetons `--esp-N` (336 valeurs remplacées). Au-delà de 32 px, ce sont des réserves de mise en page propres à un endroit (barres, rail) : elles restent écrites sur place.

Rendu : style calculé de chaque élément comparé avant et après sur les 9 écrans et 3 largeurs (190 474 éléments), quatre passes. Deux sans écart ; deux avec un écart de quelques pixels, chacun à un seul endroit et absent des autres passes (courbe de l'historique, volets du budget en cours d'ouverture) : mesure prise trop tôt, pas un effet des jetons.

Test : `tests/unit/couleurs.mjs` refuse un espacement en dur et un jeton absent ou mal nommé ; vu échouer sur l'ancien code.

### Liste « À faire par Antoni » — 21/12/2026

Demandée par Antoni : ses actions étaient éparpillées dans `RESTE-A-FAIRE.md`. Elles sont en tête du fichier, les plus utiles d'abord.

### Relevé des prix : vendeurs hors Union européenne écartés — 22/12/2026

Le relevé du 16/12/2026 (PR #118) faisait passer la lampe de 57,12 € à 42,88 €, prix d'un vendeur kényan (`xiaomihomekenya.co.ke`) renvoyé par Google Shopping. Le garde-fou des 70 % de la médiane ne l'arrêtait pas. Sur le « ok » d'Antoni : relevé corrigé dans sa PR (lampe à 56,76 €, Amazon.fr) et filtre ajouté au robot.

- Le pays se lit à l'extension du nom du marchand ; un nom qui ne dit rien est gardé. Pour un `.com`, une liste nommée : Microless (Dubaï) pour l'instant.
- Le filtre vaut aussi pour les offres mémorisées 14 jours, sinon le vendeur reviendrait au relevé suivant.
- Les vendeurs de l'Union (`.de`, `.it`…) restent acceptés : pas de douane.
- Trois tests, vus échouer sur l'ancien code.

### PWA installable et ouverte sans réseau — 22/12/2026

- Antoni revient sur l'abandon du 16/11 (« l'installer n'apporterait rien avant l'achat ») : manifeste, icônes, service worker, bandeau hors ligne et carte « Application » dans Réglages.
- Icône : le ventilo ARGB (variante D3 de la maquette, anneau au spectre RGB complet), dessinée par `scripts/icones_pwa.mjs` en trois PNG (192 et 512 « any » à coins arrondis et transparents, 512 « maskable » plein cadre à 90 % pour rester dans la zone sûre) plus l'icône d'iOS. Fond de lancement noir : le manifeste ne fixe qu'une couleur, un flash sombre est possible en thème clair.
- `sw.js` : réseau d'abord pour la page et pour `data/prices.json` (3 s de patience, puis le cache sert pendant que le réseau finit en arrière-plan), cache d'abord pour les fichiers numérotés. Il ne touche jamais une requête vers un autre site (API GitHub). Les prix ont leur propre cache, jamais vidé par une mise à jour : c'est ce qui reste hors ligne. Une réponse servie du cache porte l'en-tête `x-pcfw-cache` : la page affiche alors le bandeau et la date des prix, au lieu de les faire passer pour ceux du jour.
- `stamp_assets.py` écrit dans `sw.js` la liste des fichiers gardés et une empreinte de l'ensemble (nom du cache) ; `--check` en CI échoue si c'est périmé.
- Tests : `tests/pwa.spec.mjs` (5), avec les service workers autorisés ; tous les autres tournent avec les service workers bloqués. Les trois tests qui touchent le comportement de la page (hors ligne, API GitHub, bouton Installer) ont été vus échouer sur l'ancien `app.js`.
- Non testé : l'invite d'installation de Chrome (elle n'existe pas dans le navigateur de test ; seule la logique du bouton est simulée) et l'ouverture réelle sur le S26.

### Refonte « bento », lot 1 : jetons de couleurs et de formes — 22/12/2026

- Antoni choisit la direction C (tuiles arrondies, teintes pastel) après quatre maquettes (A cockpit mono, B papier, C bento, D console RGB). Fond sombre : noir pur gardé pour la page, cartes et tuiles teintées par-dessus ; badges des listes : icônes Material gardées ; version PC (≥ 600 px) déduite au code, sans maquette. Chantier par lots, une PR chacun : 1 jetons, 2 Budget, 3 Matériel et fiches, 4 Achats et Suivi, 5 Réglages.
- Lot 1 (`style.css` seulement) : accent indigo `#2d4bd8` (clair) / `#9db1ff` (sombre) à la place du bleu AM.31 foncé, fond de page lavande en clair, encre et séparateurs recalés, formes plus rondes (`--shape-s` 12, `--shape-m` 24, `--shape-l` 28 px), quatre jetons de tuile (`--tone-vert`, `-orange`, `-violet`, `-jaune`) prêts pour les lots suivants.
- En sombre, une carte n'est plus noire : `--paper` devient `#11121c` ; seul le fond de page reste `#000`. Un peu moins d'économie OLED, assumé. Les tests qui fixaient « carte noire » et l'ancien fond clair ont été remplacés par le nouveau contrat (page noire pure, carte teintée), pas supprimés.
- Contrastes mesurés avant d'écrire : le plus bas est 4,72:1 (texte discret sur la tuile jaune en sombre) ; axe-core passe sur tous les onglets, clair et sombre.

### Refonte « bento », lot 2 : Budget — 22/12/2026

- Carte « Reste à acheter » en carte héros : accent plein (`--primary`), texte `--on-accent`, piste claire sous les segments de couleur, limite en trait blanc (le rouge se perdait sur l'accent).
- Les quatre tuiles sortent de la carte et prennent une teinte chacune : acheté vert, total violet, marges jaune, orange quand la marge est négative. Les cartes 2026 et 2027 reprennent jaune et violet.
- Arrondi de la carte héros : 24 px comme les autres cartes (28 px dans la maquette), pour que le test de cohérence des arrondis continue de tenir sans exception.
- Tests : le contrôle du thème sombre vérifie maintenant une carte ordinaire (`rgb(17, 18, 28)`) et la carte héros (accent `rgb(157, 177, 255)`). Un débordement à 840 px (tuiles sorties de la carte) corrigé par `min-width: 0` sur les tuiles.

### Refonte « bento », lot 3 : Matériel et fiches — 22/12/2026

- Chaque produit devient sa propre carte arrondie (au lieu d'un bloc rayé), avec un espace entre les cartes ; le conteneur `.item-cards` reste une `.card` transparente pour que la règle « toutes les cartes ont le même arrondi » tienne sans exception.
- Icône de ligne passée de 36 à 48 px, dans un carré teinté (violet, vert une fois acheté) ; les icônes Material restent (choix d'Antoni), pas d'abréviations en lettres.
- La fiche technique repliable s'affiche sur sa teinte violette. Contrastes vérifiés par axe-core sur tous les onglets.
- Un échec isolé de `finitions.spec.mjs:36` (première colonne figée du tableau d'historique) sous charge de la suite complète ; il passe deux fois de suite seul et l'écran n'est pas touché par ce lot : relance, pas de cause trouvée à ce stade, à surveiller.

### Refonte « bento », lot 4 : Achats et Suivi — 22/12/2026

- Achats : une carte par article (au lieu d'un bloc rayé par boutique). Suivi › Workflow : une carte par phase. Suivi › Risques : une carte par risque, teintée selon l'impact (orange élevé, jaune moyen, vert faible), via `:has()` sur la pastille d'impact, sans toucher au JavaScript.
- Historique n'a pas changé : ses graphiques et son tableau de chaleur portent déjà leurs propres couleurs, les remettre à plat aurait demandé de la logique, hors périmètre d'un lot de style.
- Un débordement à 320 px, vu échouer, venait des lignes de grille qui refusaient de descendre sous leur contenu : `grid-template-columns: minmax(0, 1fr)` sur les quatre conteneurs en grille (Matériel, Achats, Workflow, Risques).

### Refonte « bento », lot 5 : Réglages — 22/12/2026

- Réglages avait déjà pris le style des cartes par les jetons du lot 1. Reste le sélecteur de thème (et celui de l'affichage de l'historique) : trois pastilles séparées de même largeur au lieu d'un bloc soudé ; la pastille choisie en accent plein.
- Fin de la refonte : les cinq lots sont fusionnés. Non fait volontairement : la maquette desktop (déduite au code, au choix d'Antoni), l'écran Historique (graphiques) et les badges en lettres (icônes Material gardées).

### Refonte « filet » : le design calé sur les autres dépôts — 22/12/2026

- Antoni trouvait le bento (tuiles pastel, coins de 24 px, indigo) trop éloigné de ses autres dépôts. Lecture de game-library, Bricks_List, menu-cantine-pwa et AM31_Tracker : fond noir pur, cartes à peine plus claires, filet de 1 px au lieu d'ombres ou d'aplats, un seul accent, coins de 8 à 16 px.
- Choix d'Antoni : bleu AM.31 (`#2a62c9` en clair, `#8db8ff` en sombre pour le texte), aucune police d'affichage (Inter ou police système, aucun fichier ajouté), cartes noires à filet de 1 px et coins de 12 px, variante B (carte du budget encadrée de bleu, tuiles compactes), icônes Material gardées plutôt que des abréviations de trois lettres.
- Fait dans `style.css` seulement : jetons de couleurs et de formes réécrits, jetons `--tone-*` supprimés, carte héros du budget devenue une carte à filet bleu, tuiles, risques (filet rouge, ambre ou vert selon l'impact), fiches et frise sans fond teinté, ombre des cartes retirée. Structure HTML inchangée.
- Tests mis à jour sur les nouvelles valeurs (fond clair `#f7f9fc`, carte sombre `#0b0b12`, arrondi 12 px, filet bleu du héros), aucun supprimé ni affaibli.

### Refonte « filet », retouche : plus d'air et un peu de relief — 22/12/2026

- Retour d'Antoni sur le rendu : « trop plat » et « trop dense ». Maquette en trois variantes (actuel, aéré, aéré avec relief) ; il a choisi la troisième.
- Air : marge intérieure des cartes 16 → 20 px (`--card-pad`), écart entre cartes du matériel 8 → 12 px, lignes du matériel 64 → 72 px, écart des tuiles du budget 10 → 12 px.
- Relief, sans ombre ni police d'affichage : liseré d'accent en haut de la carte du budget avec un dégradé discret, liseré coloré en haut de chaque tuile (vert pour acheté et marge, rouge pour un dépassement, bleu sinon), titres de groupe en capitales espacées précédés d'une barre bleue.
- Écart avec la maquette : les tuiles du budget restent quatre (acheté, total, marge, marge PC), en grille 2 × 2 sur téléphone, car la maquette n'en montrait que trois ; l'icône du matériel reste à 48 px (la maquette en montrait 52) pour garder la grille d'origine.
- Test de marge intérieure des cartes (`coherence.spec.mjs`) mis à jour de 16 à 20 px.

### Refonte « filet », cohérence de toutes les cartes — 22/12/2026

- Demande d'Antoni : la même direction artistique sur toutes les cartes que sur la page Budget. Maquettes validées (Achats, Workflow, Risques, Réglages, clair et sombre), puis appliquées.
- Règle : les grandes cartes (`.card-pad`, phases du workflow, « depuis ta dernière visite », points critiques) ont un liseré d'accent de 3 px en haut, rouge pour les points critiques. Les conteneurs de lignes (produits, boutiques, risques) n'en ont pas : un liseré sur chaque ligne ferait un sapin.
- Première carte de l'onglet avec filet bleu et dégradé discret : Réglages (Apparence), Suivi › Historique (reste à acheter), Suivi › Workflow (phase 0). Les onglets Matériel, Achats et Risques n'ont que des lignes de liste : pas de carte à mettre en avant, ils n'ont donc pas de dégradé (les maquettes y montraient une carte d'en-tête qui n'existe pas dans le site).
- Titres de sous-section et de carte (`.section-title.sub`, `.sub-title`) : capitales espacées bleues précédées de la barre d'accent, comme « À acheter ». Les grands titres de page gardent leur style.

### Passe de cohérence après captures de tous les écrans — 22/12/2026

- Captures des 9 écrans, clair et sombre, à 390 et 1280 px : le style de #135 tient partout. Six écarts corrigés dans `style.css`.
- Décisions clés (Suivi › Risques) : sur téléphone, la valeur recouvrait le libellé « Mobilier ». Les deux passent maintenant l'un sous l'autre quand ils ne tiennent pas côte à côte, sans couper de mot.
- Articles achetés ou possédés : la pastille passe sous le prix, le nom ne s'étale plus sur 5 à 7 lignes.
- Tuiles du Budget : le montant ne se coupe plus avant son €, deux tuiles par ligne à partir de 840 px.
- Titres de boutique (Achats) : même titre de groupe que « À acheter » (capitales bleues avec barre).
- Note sous les écrans (Périphériques) : marge au-dessus.
- Non touché : la largeur des listes de Matériel sur grand écran. La règle `max-width: 56rem` existe déjà (mesure à 1280 px : 986 px de large, à cause de la taille de texte de base) ; je n'ai pas resserré sans demande.

### Matériel et Achats : carte héros comme le Budget — 22/12/2026

- Antoni : Achats et Matériel ne sont pas cohérents avec les autres écrans. Écart relevé sur les captures : Budget, Suivi et Réglages sont faits de cartes encadrées avec liseré et une première carte mise en avant ; Matériel et Achats étaient des listes à plat, avec un résumé en petit texte et un gros titre en police d'affichage. Direction validée sur un prototype injecté dans le vrai site.
- Chaque onglet (PC, Périphériques, Mobilier, Achats) ouvre maintenant par une carte héros `.tab-hero` : titre en capitales bleues avec barre, montant en grand, ligne de résumé, barre d'avancement (sauf Achats, qui garde sa phrase sur la boutique la moins chère). Même habillage que `.progress-card` du Budget (une seule règle CSS partagée).
- Le gros titre de page disparaît de ces onglets (il est dans la carte) ; les sous-titres « Écrans » et « Périphériques » restent pour séparer les deux listes.
- Texte du résumé : le montant passe dans `#hero-<onglet>`, `#summary-<onglet>` garde « à acheter · N acheté(s) sur M » (Achats : « N articles à acheter · M boutiques »). Le test « s'ouvrent sur un résumé » est adapté à ce découpage, sans rien contrôler de moins ; un test « carte héros » (titre, montant, résumé, arrondi 12 px) a été vu échouer avant le code.
- Écrans non vus regardés : formulaire d'ajout, fiche dépliée, récapitulatif et graphique de l'historique, en clair et en sombre : rien à corriger.

### Recherche sur ce qui reste à acheter — 22/12/2026

- Antoni a demandé s'il fallait changer des composants ou des périphériques, puis de chercher sur tout ce qui n'est pas acheté. Recherches sur le web (sources dans la conversation), sans achat ni modification des produits ni des prix.
- Rien ne remet la config en cause. Zen 6 est attendu en 2027, probablement après le Computex 2027, sans X3D confirmé : le 9800X3D reste le choix, la B850-A est annoncée compatible. Les RTX 50 Super sont en attente du GDDR7, sans date. Le DDR5 reste très cher jusqu'en 2027 au moins.
- Décisions d'Antoni : boîtier C8 blanc simple sans ventilos ; plan de ventilos gardé ; pas de hub pour l'instant ; bras ONKRON à 8 kg par bras ; Z207 gardé ; RAM et CPU achetés au prix du jour en juin 2027, sans plafond ; budgets IKEA gardés.
- Ajouts : la veille du site (`watch_list`, texte seulement : RTX Super, pénurie mémoire, Zen 6) et la section « Constats de la recherche du 22/12/2026 » de `RESTE-A-FAIRE.md`.
- Autres décisions d'Antoni, même séance : taille de modèle d'IA locale pas encore décidée (16 Go de GPU à confirmer avant l'achat) ; clé Windows 11 Pro OEM à 9,99 € gardée, avec le risque noté ; second SSD plus tard ; dépassement de budget accepté si les prix montent.
- Écran principal : Antoni garde le Xiaomi G Pro 27Qi après comparaison avec des mini-LED moins chers et des QD-OLED plus chers (sources dans la conversation).
- À signaler : les entrées du journal et la section « Refonte filet » de `RESTE-A-FAIRE.md` écrites pour les lots de design portent par erreur la date du 23/12/2026 ; la date réelle était le 22/12/2026 (heure de Paris). Non corrigé ici (une PR, un sujet).

### Montage des ventilos dans le C8 confirmé — 22/12/2026

- Antoni a envoyé le schéma Antec du C8 (emplacements de ventilos et de radiateurs). Il montre en bas 3×140 mm, sur le côté 3×120 mm, à l'arrière 1×140 mm et, en haut, un radiateur de 360 mm : le plan de ventilos et l'AIO 360 tiennent.
- L'alerte posée plus tôt le même jour venait d'une fiche Newegg qui ne donnait que les ventilos de 160 mm pour le bas : elle était incomplète. La ligne de `RESTE-A-FAIRE.md` est cochée.
- Reste ouvert sur les ventilos : le courant maximum des connecteurs de la B850-A et des P14 Pro Reverse.

### Veille BioniX précisée — 22/12/2026

- Question d'Antoni : les ARCTIC BioniX de 2026 sont-ils disponibles ? Oui : les BioniX P12 et P14 A-RGB sont sortis en août 2026 (120 et 140 mm, noir et blanc, à l'unité ou en pack de trois, montage modulaire en guirlande), vendus sur la boutique ARCTIC et chez plusieurs revendeurs.
- Ils se placent sous la gamme Pro et ne sont pas des Reverse. Aucune version Reverse-blade trouvée : la ligne de veille de `watch_list` le dit, le plan P12/P14 Pro Reverse reste le bon. Aucun produit ni prix modifié.

### Dates des entrées de design corrigées — 22/12/2026

- Les dix entrées de la refonte de design (lots « bento », « filet », cohérence, cartes héros) et le titre de la section « Refonte filet » de `RESTE-A-FAIRE.md` portaient « 23/12/2026 » ; la date réelle, en heure de Paris, était le 22/12/2026. Remplacées, rien d'autre modifié.
- Restent à corriger : le commentaire de `tests/coherence.spec.mjs` (ligne 115) et celui de `tests/a11y.spec.mjs` (ligne 212), qui citent « 23/12/2026 ». Pas touchés ici : changer un fichier de test relance la CI lourde pour une date dans un commentaire.

### Sept fiches techniques ajoutées — 22/12/2026

- Antoni a demandé de compléter toutes les fiches. Sept ajoutées dans `data/prices.json`, saisies à la main (`manuelle`), avec la source dite dans chaque fiche : bureau UTESPELARE et chaise MATCHSPEL (pages IKEA France, lues le 22/12), lampe Xiaomi 1S (pages mi.com fermées aux robots, lues par recherche), souris Aerox 3 Wireless (page SteelSeries de l'édition Onyx ; la Ghost n'a pas sa page), casque Arctis Nova 1P (page SteelSeries du Nova 1 noir), RAM CL38 (fiche d'un revendeur, pas de page Corsair) et manette Xbox (page de la manette standard, pas du Design Lab).
- Six articles restent sans fiche, faute de source sûre : Hagibis Mini IPS 3,5", rallonge UGREEN TRRS, multiprise, tapis, station JoyGeek 4-en-1, support MSI otuiaim (Amazon répond 503).
- Aucun prix ni produit modifié. Les chiffres de description absents des nouvelles fiches (casque : 40 mm, 36 Ω, 20 Hz à 20 kHz) peuvent faire afficher « description à vérifier » sur la carte : normal, ils n'étaient pas sourcés.

### Fiches des produits hors budget — 22/12/2026

- Antoni ne veut pas de fiche pour ce qui est déjà acheté (Hagibis, rallonge, multiprise, tapis, JoyGeek) : il ne reste que le support MSI.
- Cinq fiches ajoutées aux produits hors budget, saisies à la main avec la source dite dans chacune : onduleur APC BR1500G-FR, webcam Insta360 Link 2C, Divoom Timebox-Evo, Kensington VeriMark Desktop 2.0 et Flexbar. Elles viennent de recherches (revendeurs et presse autant que constructeurs), pas de pages lues en entier.

### Support MSI laissé sans fiche — 22/12/2026

- Antoni laisse le support de rangement MSI Pulse 17 sans fiche technique : la ligne de `RESTE-A-FAIRE.md` sur les fiches est cochée. Les points « à confirmer » qu'elle liste restent à lire au moment de l'achat ou sur les boîtes.

### Règles communes mises à jour — 27/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit ee8accc), par la propagation automatique.

### Plus de dessins en caractères dans les documents — 27/12/2026

Demande d'Antoni (règle commune : jamais d'ASCII). Les schémas sont en Mermaid, que GitHub affiche en image, les arborescences en listes. Les anciennes entrées de ce journal restent telles quelles.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 8e29dc6), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 6b69281), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit f2010d7), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 38eb022), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit a8da7ca), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit aa58eae), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 53cb549), par la propagation automatique.

### Règles communes mises à jour — 01/01/2027

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 34a7f45), par la propagation automatique.
