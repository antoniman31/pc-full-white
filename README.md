# PC Full White — suivi budget et montage

Site de suivi du budget et du montage du PC Full White d'AntoniMan31, consultable depuis un téléphone.
**En ligne :** https://antoniman31.github.io/pc-full-white/

HTML, CSS et JS sans framework · Python (relevé des prix) · GitHub Actions et Pages.

## Principe

- **`data/prices.json` est la seule source de vérité** : prix, statuts, checklists, historique. Rien n'est codé en dur dans la page.
- **Rien ne part en ligne sans relecture** : le relevé des prix et tes modifications passent par une Pull Request, jamais par un commit direct sur `main`.
- **Tes achats et modifications restent dans ton navigateur** jusqu'à ce que tu les envoies.

```
revendeurs ──► relevé (Actions, 1er et 15) ──► PR « prix » ──┐
                                                             ├─► fusion ──► data/prices.json ──► GitHub Pages ──► site
navigateur ──► « Envoyer » ──► PR site-changes/… ────────────┘
 (achats, prix saisis)          (data/changes.json)
```

## Fonctionnalités

- **9 écrans** : Budget, Matériel (PC, Périphériques, Mobilier), Achats, Suivi (Historique, Workflow, Risques), Réglages.
- **Budget recalculé** à chaque achat, prix saisi, article ajouté ou supprimé, avec les mêmes formules que le contrôle de la CI.
- **Prix affiché = offre valide la moins chère**, avec sa fraîcheur (« relevé le 21/10 ») et les autres offres sous « Où acheter ».
- **Historique** : courbes par composant, carte thermique, budget total dans le temps.
- **Workflow de montage** : 141 étapes à cocher, enregistrées sur l'appareil.
- **Envoi des changements** vers le dépôt par Pull Request, et **lancement d'un relevé** depuis Réglages.
- **Application installable** : s'installe sur le S26 ou le PC, s'ouvre en plein écran et, sans réseau, affiche la page avec les derniers prix lus et un bandeau qui le dit.
- **Trois thèmes** (Auto, Clair, Sombre noir pur pour OLED), impression en clair, export CSV.

## Utiliser le site

**Navigation.** Barre du bas sous 600 px ; dès 600 px, barre latérale avec icônes, sous-onglets avec icônes et texte 10 % plus grand. Les sous-onglets se parcourent aussi au swipe.

**Thèmes.** Réglages ou icône en haut de page. En Auto, le thème suit le système. L'impression repasse toujours en clair.

**Vérification d'un prix.** Sous chaque prix, le site dit ce que le dernier relevé a pu faire : « vérifié le 08/12 », ou une alerte ambre « non confirmé » / « sans réponse » (la raison est dans la carte dépliée), ou « estimation, non suivie » pour un article sans source. Tant qu'un article n'a pas d'état (avant le premier relevé qui l'écrit), la mention se déduit des offres : alerte si le prix a plus de 7 jours ou repose sur une seule boutique (IKEA, seul vendeur de ses produits, est exclu de cette règle).

**Installer l'application.** Réglages › Application : le bouton « Installer » n'apparaît que quand le navigateur propose l'installation (Chrome sur Android et sur PC) ; sinon, menu ⋮ › « Installer l'application ». Le premier chargement doit se faire en ligne. Sans réseau, la page et les prix viennent du cache de `sw.js` et un bandeau donne la date des prix ; dès que le réseau revient, ce sont les prix du serveur qui s'affichent. L'envoi des changements et le lancement d'un relevé (API GitHub) exigent le réseau.

**Envoyer ses changements.** Achats, prix saisis, produits modifiés, articles ajoutés ou supprimés :
1. Dans Réglages, colle un **token GitHub fine-grained** limité à ce dépôt : *Contents*, *Pull requests* et *Actions* en écriture, 90 jours maximum. Il reste dans ce navigateur ; « Oublier le token » l'efface.
2. « Envoyer » crée la branche `site-changes/…`, y écrit `data/changes.json` et ouvre la PR. Un envoi suivant met à jour la même PR tant qu'elle est ouverte.
3. `.github/workflows/site-changes.yml` applique `changes.json` à `prices.json` (`scripts/apply_changes.py`), contrôle la cohérence et commit le résultat. Il remet aussi à jour les PR `site-changes/…` ouvertes quand `main` change.
4. Fusionne la PR, puis « Vider ma liste locale » dans Réglages une fois le site republié.

**Lancer un relevé.** La carte « Relevé des prix » de Réglages propose « Relevé complet » (ouvre une PR de prix) et « Essai » (n'écrit rien, rapport dans le résumé du job). Chaque lancement demande une confirmation : un relevé consomme des recherches SerpApi. La page suit l'avancement toutes les 15 secondes et affiche le lien de la PR. La fusion reste manuelle.

**Checklist de montage.** Chaque case est enregistrée dans le `localStorage` de l'appareil : pas de compte, pas de synchronisation entre téléphone et PC.

## Relevé des prix

Le 1er et le 15 de chaque mois à 7 h UTC, ou à la main (*Actions → Relevé des prix → Run workflow*). Le script ouvre une PR, en brouillon si le contrôle de cohérence échoue.

| Règle | Valeur |
|---|---|
| Prix retenu | l'offre valide la moins chère |
| Offre valide | le nom de la fiche contient les mots attendus et aucun mot interdit (`scraper/sources.json`) |
| Écarté comme absurde | prix sous 70 % de la médiane, ou hors de 0,5 à 2 fois le prix actuel |
| Écrit seulement si | au moins 2 sites concordent (1 pour IKEA) **et** la variation reste sous 30 % |
| Sinon | le prix est *proposé* dans la description de la PR |
| Articles achetés | figés ; sans source : listés « sans source » dans le rapport |

**Respect des sites.** Données structurées uniquement (JSON-LD, microdata, Open Graph, via [extruct](https://github.com/scrapinghub/extruct)), jamais « le premier montant de la page ». Identifiant `pc-full-white-price-check`, `robots.txt` respecté, une requête toutes les 3 s par site. Un site qui bloque est signalé, pas contourné.

**Liens d'achat.** Chaque article garde dans `prices.json` (`offers`) les fiches qui ont servi : revendeur, adresse, prix, date. Une fiche momentanément injoignable garde son lien 60 jours. Materiel.net, illisible depuis GitHub, reste en lien d'achat seulement (`link_only`).

**État de vérification.** À chaque relevé (hors essai et sélection partielle), chaque article suivi reçoit `verif` dans `prices.json` : `{date, etat, raison}`, avec `etat` = `verifie` (prix confirmé par assez de sites), `a_confirmer` (1 source sur 2 requises, variation trop forte…), `sans_reponse` ou `sans_source`. Seul `verifie` compte comme une vérification. Le résumé du relevé commence par la liste des articles non vérifiés et leur raison. Un renommage fait depuis le site (`data/changes.json`) marque l'article « produit modifié » : ses sources ne sont plus lues tant que ce renommage reste dans `changes.json`.

**Google Shopping et Amazon (SerpApi).** Pour les articles que les fiches directes ne confirment pas (Cdiscount, Darty et Fnac interdisent les robots, Materiel.net refuse GitHub, Amazon n'a pas d'API ouverte). Forfait gratuit de 250 recherches par mois ; au plus 40 par passage (25 Shopping, 15 Amazon, Amazon en dernier recours). Une offre vue il y a moins de 14 jours reste valable si le vendeur ne ressort pas aujourd'hui (« mémorisée » dans le rapport). Un vendeur situé hors de l'Union européenne d'après son nom (`.co.ke`, `.co.uk`…, ou la liste `HORS_UE` de `shopping.py` pour un `.com`) est écarté : port, douane et TVA s'ajouteraient. Les produits de référence génériques (`auto: false`) ne sont jamais écrits sans ton accord. Activation : secret de dépôt `SERPAPI_KEY` (*Settings → Secrets and variables → Actions*). Sans lui, le complément est désactivé sans rien casser.

**Modes manuels** (champ *mode*) :

| Mode | Effet |
|---|---|
| `releve` | relevé complet, écrit les prix, ouvre une PR (mode des passages automatiques) |
| `essai` | idem sans rien écrire ; rapport dans le résumé du job |
| `decouverte` | cherche des fiches par nom chez chaque revendeur, ouvre une PR sur `sources.json` |
| `essai-decouverte` | idem sans PR |
| `sonde` | teste des adresses collées dans le champ *adresses* |

**Ajouter une source.** Dans `scraper/sources.json`, ajoute `{"retailer": "ldlc", "url": "https://…"}` à `sources` de l'article. Pour vérifier qu'une adresse est lisible, utilise d'abord `sonde`. En local : `pip install -r scraper/requirements.txt`, puis `python3 scraper/update_prices.py --dry-run` (ou `--probe URL`).

**Fiches techniques.** À chaque relevé complet, le script lit aussi la fiche technique de chaque article (une requête de plus) et l'écrit sous `fiche` dans `prices.json`. Quatre sites ont un lecteur : LDLC (en français), Rue du Commerce, PC&Co et mi.com (Xiaomi, en anglais) ; un autre site reste « fiche non lue » ; le site la montre dans un pli « Fiche technique complète ». Une fiche n'est gardée que si sa désignation correspond aux motifs `match` de l'article. Pour un produit vendu par l'un de ces sites, ajoute `"fiche_url"` à son entrée de `sources.json` (pour LDLC, l'adresse est déduite de sa source si elle manque). Une fiche saisie à la main n'est jamais écrasée : celle du disque dur vient de la fiche Seagate, celle du clavier d'Epomaker (revendeur, modèle ANSI), celle des ventilos SIDE de LDLC (variante noire). Les fiches marquées `"manuelle": true` (OS, outils, velcro, clips, bras) ne viennent d'aucune page lue : elles reprennent l'intitulé du produit ou plusieurs fiches de revendeurs, et le site écrit « saisie à la main ». Leur adresse est facultative, mais toujours en https si elle existe. `python3 scraper/update_prices.py --fiches` lit seulement les fiches, sans toucher aux prix. Un article sans fiche s'affiche « Fiche technique non lue ».

Carte ouverte : trois chiffres clés tirés de la fiche, le moins cher en bloc « Meilleur prix » puis les autres magasins comparés (barre et écart en euros), « Mon installation » (champ `usage`, jamais écrasé par le relevé) et une alerte « description à vérifier » quand un chiffre écrit à la main n'est dans aucune ligne de la fiche. Deux colonnes à partir de 840 px.

## Structure

```
pc-full-white/
├── data/
│   ├── prices.json          # source de vérité
│   └── changes.json         # changements envoyés depuis le site
├── site/
│   ├── index.html           # page unique, sprite d'icônes, politique de sécurité
│   ├── style.css            # design system Full White (Material 3)
│   ├── app.js               # génère tout depuis prices.json
│   ├── sw.js                # service worker : page et prix gardés pour l'ouverture sans réseau
│   ├── manifest.webmanifest # nom, couleurs et icônes de l'application installée
│   ├── icons/               # icônes PNG (ventilo ARGB), refaites par scripts/icones_pwa.mjs
│   └── fonts/               # polices auto-hébergées
├── scraper/                 # relevé : update_prices.py, sources.json, retailers.json,
│   └── tests/               #   extract / fetch / aggregate / recompute / shopping / discover / changes / specs
├── scripts/
│   ├── check_prices.py      # recalcule les totaux, refuse un JSON incohérent
│   ├── apply_changes.py     # applique changes.json à prices.json
│   ├── stamp_assets.py      # numéros de version des fichiers + empreinte de la politique de sécurité + liste de sw.js
│   └── icones_pwa.mjs       # redessine les icônes de l'application (à lancer seulement si le dessin change)
├── tests/                   # Playwright (15 fichiers) ; unit/ : logique pure, sans navigateur
├── docs/                    # archive : anciens PDFs (Sauvegarde, LITE, Workflow)
├── .github/workflows/
│   ├── checks.yml           # données, tests du scraper, tests de logique, accessibilité
│   ├── update-prices.yml    # relevé le 1er et le 15 + modes manuels
│   └── site-changes.yml     # applique et rafraîchit les PR site-changes/…
├── SPEC.md                  # spécification accessibilité / Material 3
├── RESTE-A-FAIRE.md         # ce qui reste
├── JOURNAL.md               # histoire et décisions
├── CLAUDE.md                # règles de travail
└── index.html               # redirection vers site/
```

## Développer

```bash
python3 -m http.server 8000      # puis http://localhost:8000/site/
```

Le serveur sert **la racine du dépôt**, pas `site/` : `app.js` lit `../data/prices.json`. C'est aussi ainsi que GitHub Pages sert le projet.

```bash
python3 scripts/check_prices.py data/prices.json   # cohérence des données (CI)
node --check site/app.js                           # syntaxe (CI)
node --test tests/unit/logique.mjs                 # logique du budget, < 1 s (CI)
python3 -m unittest discover -s scraper/tests      # scraper, sans réseau (CI)
python3 scripts/stamp_assets.py                    # après toute modif de app.js, style.css ou du script du <head>
npm ci && npx playwright install chromium          # la première fois
npx playwright test                                # ~415 tests, environ 4 minutes
```

| Tests | Nombre | Rôle |
|---|---|---|
| `scraper/tests` (Python) | 179 | extraction, concordance, recalcul des totaux, changements, Shopping, fiches techniques |
| `tests/unit` (Node) | 21 | nettoyage des changements locaux, calcul du budget |
| `tests/*.spec.mjs` (Playwright, bureau et mobile) | ~415 | accessibilité (axe, clair et sombre), clavier, cohérence visuelle, envoi, relevé, fraîcheur, politique de sécurité |

**Conventions.**
- `stamp_assets.py` écrit `?v=<empreinte>` sur `style.css` et `app.js`, l'empreinte du script du `<head>` dans la politique de sécurité, et dans `sw.js` la liste des fichiers gardés hors ligne avec une empreinte de l'ensemble (elle nomme le cache : un fichier modifié fait jeter l'ancien). La CI échoue si tu l'oublies.
- Les tests tournent avec les service workers bloqués (`playwright.config.mjs`), pour que le cache ne remplace pas les réponses simulées ; seul `tests/pwa.spec.mjs` les active.
- Seuils d'écran autorisés : 599, 600, 839, 840, 1199, 1200 px (un test le vérifie). Texte courant 12 px minimum.
- Les couleurs sont des tokens CSS avec `light-dark()` ; les données gardent des emojis (`prices.json`), traduits en pictogrammes par `EMOJI_ICON` dans `app.js`.
- La logique testée sans navigateur est repérée par `// >>> logique pure` et `// <<< fin logique pure` dans `app.js`.

## Sécurité

- **Token** : stocké dans le navigateur seulement, limité à ce dépôt, 90 jours maximum. Droits nécessaires : *Contents*, *Pull requests*, *Actions* (écriture).
- **Politique de sécurité du contenu** (balise `<meta>`) : scripts et styles du site uniquement (ni `<script>` ni `style="…"` ajoutés), connexions limitées au site et à `api.github.com`. Aucune requête vers un tiers : polices auto-hébergées. `frame-ancestors` n'est pas prise en charge dans une balise meta, donc l'affichage dans une iframe n'est pas bloqué.
- **Branche `main`** : protège-la (PR obligatoire) pour que le token ne puisse rien y pousser directement.
- **Actions épinglées par SHA**, mises à jour par Dependabot (mensuel).

## Déployer

1. **Settings → Pages**, source **Deploy from a branch**.
2. Branche `main`, dossier `/ (root)` : `index.html` à la racine redirige vers `site/`.
3. Sauvegarder ; l'adresse apparaît après 1 à 2 minutes.
4. Ne pas remettre de `.nojekyll` : c'est Jekyll qui remplit `site/version.json` (commit et date affichés dans Réglages › À propos).

## Crédits

Pictogrammes : [Material Symbols](https://fonts.google.com/icons) (Google, style « outlined », licence Apache 2.0), extraits de `@material-symbols/svg-400` et intégrés au sprite de `site/index.html`.

*AntoniMan31, dev Android et web amateur, Toulouse.*
