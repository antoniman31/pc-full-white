# Ce qui reste à faire

> Anciennement `TODO.md` (renommé le 16/11/2026, règle commune des dépôts). L'histoire et les décisions sont dans `JOURNAL.md`.

Liste de travail courte, pas un journal. Dernière mise à jour : 22/12/2026.
Le projet est un suivi de budget et de montage pour un achat en mai-juin 2027 :
ne pas sur-construire.

## À faire par Antoni (liste du 21/12/2026)

L'essentiel d'abord ; le détail et les points plus anciens restent dans les sections suivantes. Dis à Claude ce qui est vu : la ligne part.

- [ ] **S26, barre du bas et « Réglages »** : en portrait et en paysage, dans Chrome et depuis l'icône installée.
- [ ] **S26, budget** : les barres sont remplies ; dans Matériel › PC, glisser vers la droite ne change pas d'onglet.
- [ ] **S26 ou PC, Réglages › À propos** : pas de « version inconnue ».
- [ ] **PC, clavier** : Réglages › Thème et Historique, avec Tab puis les flèches.
- [ ] **Avant l'achat (mai-juin 2027)** : longueur du GPU dans le C8, carte mère, RAM et prix à reconfirmer (section suivante).

## Points ouverts sur la config

- [ ] Carte mère ASUS ROG B850-A GAMING WIFI7 NEO : ~280 € vu sur Amazon (Azerty NL, vendeur tiers, 6 restants) le 21/10. À reconfirmer avant l'achat.
- [ ] RAM : remplacée le 10/12/2026 par la CL38 CMH32GX5M2D6000Z38W, 720 € sur Amazon.fr (seule offre vue, « à confirmer » : le relevé veut 2 sources). Antoni cherche d'autres vendeurs ; en ajouter dans `scraper/sources.json` (la fiche doit contenir la référence dans son nom). Vérifier sur la fiche que la référence est bien la version blanche (« W » = blanc d'après Corsair).
- [ ] GPU Gigabyte Eagle OC ICE SFF : 1 319,99 € (Fnac/Darty, 21/10). Blanche confirmée (fiche PLE). Longueur en mm non trouvée : vérifier qu'elle passe dans le C8.
- [ ] Veille GPU mensuelle : prix et dispo Eagle ICE ; alternatives ASUS TUF White standard 1 673 € (pas la version BTF, incompatible avec la CM) et Zotac Solid Core OC White (~1 099-1 367 €, en rupture). Plafond 1 479 €.
- [ ] Enceintes Logitech Z207 : 54,98 € PCComponentes, stock non confirmé. Cordon secteur 1,75 m et jack fournis (test Clubic + avis LDLC, pas de fiche constructeur).
- [ ] Bras ONKRON G160-W : choisir la fixation sur l'UTESPELARE (plateau avec partie en grillage à l'arrière) d'après la fiche ONKRON et l'épaisseur du plateau, AVANT de percer ou de pincer (charge max à confirmer : 8 kg ou 16 kg selon les vendeurs). Scie-cloche et foret ont été retirés du budget : les racheter si un trou est nécessaire.
- [ ] Stock UTESPELARE 160 cm : vérifier chez IKEA Toulouse Sud avant déplacement.
- [ ] Multiprise parafoudre : choisir son emplacement sous le plateau (elle était prévue au dos du caisson ALEX).
- [ ] Prix à reconfirmer : lampe Xiaomi 1S, outils Amazon, type de licence Windows 11 Pro, velcro (7,77 € saisi, une seule source) et support otuiaim (22,14 € lu sur la fiche Amazon B0CXY4NBK6 le 10/12/2026, à relire avant l'achat : le relevé ne lit pas Amazon).
- [ ] Prix non vérifiés (décision du 10/12/2026 : vraiment tous) : fait pour le G Pro 27Qi (fiche Pixmania), l'OS et le support MSI (recherche SerpApi). **À faire** : choisir deux produits précis (tournevis magnétique, serre-câbles blancs) à la place de « outils de montage ». **À vérifier au prochain relevé** (lance un « Essai » dans Réglages) : boîtier, ventilos SIDE, lampe, velcro, clips, OS et support MSI ne passent que par les recherches SerpApi, aucune fiche directe lisible n'ayant été trouvée.
- [x] Relevé automatique le 1er et le 15 (dernier : 15/11, 21 prix vérifiés sur 26 articles couverts, 29 à suivre).

## Constats de la recherche du 22/12/2026 (ce qui reste à acheter)

Recherches sur le web, sources dans la conversation ; rien n'a été acheté ni modifié dans les produits.

- [x] **Montage des ventilos dans le C8** : le boîtier est le blanc simple, sans ventilos (confirmé). Le schéma Antec envoyé par Antoni (22/12/2026) donne en bas 3×140 mm, sur le côté 3×120 mm, à l'arrière 1×140 mm et un radiateur de 360 mm en haut : le plan (3 P14 en bas, 3 P12 sur le côté, 1 P14 à l'arrière, AIO 360 en haut) tient. L'alerte d'une première lecture (2 emplacements de 160 mm en bas, d'après une fiche Newegg incomplète) est levée.
- [ ] **Connecteurs ventilo de la B850-A** : le manuel liste CHA_FAN1 à 4, CPU_FAN, CPU_OPT et AIO_PUMP (7). Il reste environ 5 connecteurs pour 7 ventilos ; les P12 Pro Reverse sont limités à 2 par port de 1 A, et le courant maximum des connecteurs de la carte et des P14 Pro Reverse n'est pas trouvé. ARCTIC vend un hub de ventilos (jusqu'à 10 ventilos) et fournit un répartiteur avec les P14 Pro Reverse. Les Reverse n'acceptent que le PWM. Antoni préfère ne pas ajouter de hub pour l'instant.
- [ ] **Bras ONKRON G160-W** : 8 kg par bras et 16 kg au total (source la plus cohérente), pas 10 kg. Le G Pro 27Qi pèse 3,9 kg sans pied (6 kg avec) : il passe. VESA du 27Qi à confirmer (75×75 ou 100×100), le bras accepte les deux.
- [ ] **IKEA France** : stock du bureau UTESPELARE (réf. 105.715.32) et de la chaise MATCHSPEL gris clair (réf. 905.715.28 en Allemagne et en Lettonie, à vérifier sur la fiche française) à contrôler sur ikea.fr ou en magasin. La chaise est marquée « dernière chance d'achat » en Lettonie. Les budgets (219 € et 179 €) viennent d'un devis réel d'Antoni : à garder.
- [ ] **Enceintes** : le Z407 n'existe pas en blanc en France (graphite ou noir, 109,99 € chez Logitech, soit environ 54 € de plus). Antoni garde le Z207 blanc.
- [ ] **Achat de la RAM et du CPU en juin 2027** : décision d'Antoni, sans plafond de prix. Les prévisions placent le pic de tension de la RAM jusqu'au deuxième trimestre 2027 ; le prix du jour sera à regarder au moment de l'achat.
- [ ] **IA locale et GPU** : Antoni ne sait pas encore quelle taille de modèle viser. Les 16 Go de la RTX 5070 Ti suffisent pour de petits modèles (7 à 14 milliards de paramètres) ; au-delà, ils sont justes et une carte de 24 Go serait à comparer (la 5070 Ti Super n'a pas de date). À trancher avant l'achat du GPU.
- [ ] **Windows 11 Pro à 9,99 €** : Antoni garde la clé OEM. C'est une clé revendue par un tiers, pas une licence Microsoft : elle peut être révoquée. Noter le vendeur et garder la preuve d'achat.
- [ ] **Stockage** : SSD 2 To plus HDD 5 To pour l'instant ; un second SSD plus tard. Nombre d'emplacements M.2 libres de la B850-A non vérifié.
- [ ] **Marge** : Antoni accepte un dépassement du budget si les prix montent d'ici juin 2027 (aujourd'hui -26 € vs la prime, -495 € sur le PC seul). Pas de liste de coupes prévue.
- [ ] **Écran principal** : Antoni garde le Xiaomi G Pro 27Qi (296,53 €), priorité à l'image (jeux solo, films). Alternatives vues et écartées pour l'instant : KTC M27T6 (VA mini-LED, environ 220-270 €, sans test complet), AOC Q27G3XMN (mini-LED, prix contradictoire), QD-OLED 240 Hz à environ 379-386 € (AOC Q27G41ZDF, Lenovo Legion 27Q-10). Reconfirmer le prix du Xiaomi avant l'achat : 299 € au lancement, 349 € chez Fnac.

## Améliorations du site

Dernière mise à jour de cette section : 21/10/2026.

- [x] **Mode sombre** : fait (suit le système, bouton auto / clair / sombre). Les tokens
  couleur portent leurs deux valeurs via `light-dark()`.
- [x] **Accessibilité** (clavier, contrastes, cibles de 48 px) et **système Material 3** :
  faits, voir `SPEC.md`.
- [x] **Parité avec les PDF** : donut, avancement, récap des achats, historique détaillé.
- [x] **Polices auto-hébergées** (`site/fonts/`) : plus aucune requête vers un tiers.
- [x] **Signature AM.31** (25/11/2026, règle commune « Interface ») : Réglages se termine par « À propos », le logo AM.31 (bleu de marque ;
  double clic : bleu d'origine, puis retour), « Fait par
  AntoniMan31/Claude Code » et la version publiée (commit et jour), lue dans `site/version.json` que GitHub Pages remplit
  (21/12/2026, plus de requête vers GitHub). À vérifier sur le site publié : la ligne n'affiche pas « version inconnue ».
- [x] **Couleurs en jetons** (24/11/2026) : plus aucune couleur en dur dans `style.css`, gardé par `tests/unit/couleurs.mjs`.
- [x] **Espacements en jetons** (21/12/2026) : `--esp-N` jusqu'à 32 px, gardé par `tests/unit/couleurs.mjs`.
- [x] **Swipe entre onglets** : `onglets.spec.mjs` échoue en local sur le Chromium du conteneur cloud, mais passe en CI (vérifié sur #90, 24/11/2026) : rien à corriger dans le site.
- [x] **Messages d'erreur GitHub** (24/11/2026) : forme « constat : action ». À vérifier : coller un token périmé dans Réglages.
- [x] **Garde-fou du scraper** : `update-prices.yml` lance `check_prices.py` avant d'ouvrir
  la PR (qui passe en brouillon si le contrôle échoue). Une PR ouverte avec le
  `GITHUB_TOKEN` par défaut ne déclenche pas `checks.yml`.
- [x] **Relevé multi-sites, deux fois par mois** : le moins cher de toutes les offres valides (validées par
  le nom du produit), totaux / récap / historique recalculés, bilan affiché sur le site. Voir le
  README. `scraper/sources.json` couvre 26 articles ; restent sans source : OS, outils de
  montage, support MSI Pulse 17.
- [x] **Prix cible** (16/11/2026) : champ facultatif `target_price` d'un article de
  `data/prices.json` ; le rapport de chaque relevé dit l'écart, et « cible atteinte » quand un
  prix **vérifié** passe dessous. Seul le GPU en a un (le plafond de 1 479 € de la veille GPU) :
  ajoute les tiens à la main dans `prices.json`.
- [x] **Actions épinglées par SHA** + Dependabot mensuel (`.github/dependabot.yml`).
- [x] **PWA installable et hors ligne** : abandonnée le 16/11/2026, **reprise le 22/12/2026 à la demande d'Antoni** (icône : le ventilo
  ARGB, anneau au spectre RGB). Manifeste, `sw.js`, bandeau hors ligne, carte « Application » dans Réglages.
- [x] **Export / import des cases du workflow** (16/11/2026) : les cases cochées voyagent dans
  le fichier « Exporter » de Réglages, avec les changements. À l'import elles s'ajoutent à
  celles de l'appareil sans jamais en décocher ; un fichier d'avant reste valable.
- [ ] **PDF générés depuis le site** (`npm run build:pdf`) : à faire. Les PDF actuels sont
  dessinés à la main et divergent des données.
- [ ] **Synchro entre appareils (Worker Cloudflare)** : en suspens. L'export / import
  couvre le besoin de sauvegarde ; ne l'engager que si deux appareils doivent vraiment
  rester synchronisés. Plan d'origine : Worker dédié `pc-full-white-sync`, code de synchro
  de 26 caractères dont seule l'empreinte SHA-256 sert de clé KV, refus d'écrasement
  horodaté, déploiement par GitHub Actions.

## Optionnel

- [ ] `LICENSE` : à décider. Un repo public sans licence est « tous droits réservés » par défaut. Reprendre la même que les autres repos publics (ex. gta6-backend, game-library) si on veut en mettre une.
- [ ] Fiches techniques : 27 articles sur 33 en ont une (le 22/12/2026, sept ajoutées à la main : RAM CL38, casque, souris, manette, bureau, chaise, lampe ; voir le journal pour les sources). Manquent : Hagibis, rallonge jack UGREEN, multiprise, tapis, station JoyGeek et support MSI otuiaim (recherches sans résultat sûr : lien, référence ou photo de la boîte à fournir). À confirmer sur les sept ajoutées : la souris (page de l'édition Onyx, la Ghost n'a pas sa page ; version 2022 ou Gen 2 à lire sur la boîte), le casque (253 g ou 236 g selon la page), la RAM (fiche d'un revendeur, pas de Corsair), la manette (page de la manette standard) et la lampe (page fermée aux robots, lue par recherche). Les ventilos SIDE montrent la fiche de la variante noire : à confirmer pour le blanc.
- [ ] A24i : le modèle suivi est l'« A24i 2026 » (144 Hz, 6 ms, 300 nits d'après mi.com), mais les sources de prix de `sources.json` (Grosbill, Cybertek, Cdiscount, Darty, Fnac) décrivent l'ancien A24i à 100 Hz. À vérifier : le prix suivi est peut-être celui du mauvais produit.
- [ ] Cartes : la ligne courte du modèle n'est pas générée depuis la fiche (gabarit par type de produit, utile seulement pour les articles qui ont une fiche). À reprendre si besoin.

## Décisions prises

Dans `JOURNAL.md`, avec leur date.

## À vérifier sur le S26 ou le PC (PWA, 22/12/2026)

- [ ] Après publication, ouvre le site en ligne une fois, puis Réglages › Application : la carte dit « Disponible sans réseau : oui, avec les prix du … ».
- [ ] Chrome propose l'installation (bouton « Installer l'application » dans Réglages, ou menu ⋮) ; l'icône du ventilo apparaît sur l'écran d'accueil, ronde ou carrée sans être rognée.
- [ ] Mode avion, puis ouvre l'application : la page s'affiche avec le bandeau « Hors ligne : les prix affichés datent du … ». Réseau remis : le bandeau disparaît après rechargement.
- [ ] L'écran de lancement est noir ; en thème clair, note si le flash sombre te gêne (le manifeste ne peut fixer qu'une couleur).

## Refonte « filet » (22/12/2026)

Le bento (tuiles pastel, indigo) a été remplacé le jour même par un design calé sur tes autres dépôts : noir, filet de 1 px, bleu AM.31 (histoire dans `JOURNAL.md`).

- [x] Jetons de couleurs et de formes, Budget, Matériel, Achats, Suivi, Réglages (une seule PR : les jetons changent tout d'un coup).
- [ ] À vérifier sur le S26 : la carte sombre `#0b0b12` sur le noir et son filet, la carte du budget encadrée de bleu, les risques à filet coloré, les chiffres en texte agrandi ; la nouvelle densité (cartes plus aérées, liserés colorés) : dis si elle te va.
