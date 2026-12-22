// Tests unitaires de la logique pure de app.js (nettoyage des changements locaux, calcul du budget).
// Pas de navigateur : les blocs repérés par « >>> logique pure » / « <<< fin logique pure » sont extraits du
// fichier et exécutés dans un contexte vide. Lancer : node --test tests/unit/logique.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";

const src = readFileSync(new URL("../../site/app.js", import.meta.url), "utf-8");
const blocs = [...src.matchAll(/\/\/ >>> logique pure[^\n]*\n([\s\S]*?)\n\/\/ <<< fin logique pure/g)].map((m) => m[1]);
assert.ok(blocs.length >= 4, `blocs de logique pure trouvés : ${blocs.length}`);
const L = vm.runInNewContext(
  blocs.join("\n") + "\n({ round2, priceOK, priceOf, isLeft, sumLeft, sumBought, cleanOverlay, cleanChecklist, recomputeBudget, recomputeRecap, ITEM_SECTIONS, ghError, versionTexte, estDoubleClic, todayISO, horodatageParis, joursDepuis, tuilesDeFiche, nombresUnites, ecartsFiche })",
  {},
);
const BASE = JSON.parse(readFileSync(new URL("../../scraper/tests/fixtures/prices_baseline.json", import.meta.url), "utf-8"));
const copie = () => structuredClone(BASE);
// Les objets créés dans le contexte vm ont d'autres prototypes : on compare des copies JSON.
const json = (x) => JSON.parse(JSON.stringify(x));

test("round2 et priceOK", () => {
  assert.equal(L.round2(1.005 * 100), 100.5);
  assert.equal(L.round2(2.346), 2.35);
  for (const v of [0, -1, NaN, Infinity, "12", null, undefined, 100000, 1e6]) assert.equal(L.priceOK(v), false, String(v));
  for (const v of [0.01, 12, 99999.99]) assert.equal(L.priceOK(v), true, String(v));
});

test("priceOf : prix fixe, milieu d'une fourchette, sinon 0", () => {
  assert.equal(L.priceOf({ price: 450 }), 450);
  assert.equal(L.priceOf({ price: 0 }), 0);
  assert.equal(L.priceOf({ price_min: 100, price_max: 200 }), 150);
  assert.equal(L.priceOf({}), 0);
});

test("cleanOverlay rejette ce qui n'est pas un fichier de changements valide", () => {
  for (const raw of [null, undefined, "x", 42, [], {}, { version: 2, items: {} }, { version: "1" }]) assert.equal(L.cleanOverlay(raw), null, JSON.stringify(raw));
});

test("cleanOverlay écarte les identifiants dangereux et les achats sans prix valable", () => {
  const raw = {
    version: 1,
    items: {
      cpu: { status: "bought", paid: 449.999, vendor: "  LDLC  ", date: "2026-10-21" },
      "__proto__": { status: "to_buy" },
      "a b": { status: "to_buy" },
      ram: { status: "bought", paid: -5 },
      gpu: { status: "bought", paid: "1400" },
      ssd: { price: null },
      alim: { price: 129.994, name: "  Alim  ", model: "x".repeat(300) },
      os: { date: "n'importe quoi", status: "bought", paid: 10, vendor: "y".repeat(100) },
      vide: { rien: true },
    },
  };
  const out = json(L.cleanOverlay(raw));
  assert.deepEqual(out.items.cpu, { status: "bought", paid: 450, vendor: "LDLC", date: "2026-10-21" });
  assert.equal(out.items.ram, undefined);          // prix payé négatif : tout l'achat tombe
  assert.equal(out.items.gpu, undefined);          // prix en texte : écarté
  assert.deepEqual(out.items.ssd, { price: null }); // revenir au prix automatique
  assert.equal(out.items.alim.price, 129.99);
  assert.equal(out.items.alim.name, "Alim");
  assert.equal(out.items.alim.model.length, 160);
  assert.equal(out.items.os.date, "");              // date invalide vidée, achat gardé
  assert.equal(out.items.os.vendor.length, 60);
  assert.equal(out.items.vide, undefined);
  assert.equal(Object.keys(out.items).includes("__proto__"), false);
  assert.equal(Object.keys(out.items).includes("a b"), false);
});

test("cleanOverlay : articles ajoutés (doublons, section inconnue, icône et lien par défaut)", () => {
  const raw = {
    version: 1,
    items: {},
    added: [
      { id: "u1", section: "mobilier", name: "Étagère", price: 30, url: "https://ex.fr/a" },
      { id: "u1", section: "mobilier", name: "Doublon", price: 1 },
      { id: "u2", section: "nimporte", name: "Section inconnue" },
      { id: "u3", section: "screens", name: "   " },
      { id: "u4", section: "screens", name: "Écran", price: -3, url: "http://pas-https.fr" },
      { id: "!!", section: "screens", name: "Mauvais id" },
    ],
  };
  const out = json(L.cleanOverlay(raw));
  assert.deepEqual(out.added.map((a) => a.id), ["u1", "u4"]);
  assert.equal(out.added[0].icon, "📦");
  assert.equal(out.added[0].url, "https://ex.fr/a");
  assert.equal(out.added[1].price, 0);
  assert.equal("url" in out.added[1], false);
});

test("budget : sans changement, les totaux recalculés égalent ceux du relevé", () => {
  const b = json(L.recomputeBudget(BASE, copie()));
  const ref = BASE.budget_summary;
  for (const k of ["remaining_to_buy", "already_bought", "total_complete", "pc_total", "margin_vs_prime", "pc_margin"]) {
    if (k in ref) assert.equal(b[k], ref[k], k);
  }
});

test("budget : acheter un article du PC baisse le reste à acheter de son prix et monte le déjà acheté du prix payé", () => {
  const d = copie();
  const cpu = d.pc_components.find((i) => i.id === "cpu");
  const avant = json(L.recomputeBudget(BASE, copie()));
  cpu.status = "bought";
  cpu.price = 400;                       // prix payé : l'article acheté porte son prix payé
  const apres = json(L.recomputeBudget(BASE, d));
  const prixPlanifie = BASE.pc_components.find((i) => i.id === "cpu").price;
  assert.equal(apres.remaining_to_buy, L.round2(avant.remaining_to_buy - prixPlanifie));
  assert.equal(apres.already_bought, L.round2(avant.already_bought + 400));
  assert.equal(apres.pc_total, L.round2(avant.pc_total - prixPlanifie));
});

test("budget : un article en main (owned_external) ne compte ni dans le reste ni dans le déjà acheté", () => {
  const d = copie();
  const avant = json(L.recomputeBudget(BASE, copie()));
  const it = d.pc_components.find((i) => i.id === "ram");
  it.status = "owned_external";
  const apres = json(L.recomputeBudget(BASE, d));
  assert.equal(apres.already_bought, avant.already_bought);
  assert.equal(apres.remaining_to_buy, L.round2(avant.remaining_to_buy - BASE.pc_components.find((i) => i.id === "ram").price));
});

test("récapitulatif : une ligne dont tous les articles sont achetés disparaît, un article ajouté a sa ligne", () => {
  const d = copie();
  const avant = json(L.recomputeRecap(BASE, copie()));
  assert.ok(avant.length > 0);
  assert.ok(avant.every((r) => r.price > 0));
  d.mobilier.push({ id: "u1", name: "Étagère", price: 30, user: true, status: "to_buy" });
  const apres = json(L.recomputeRecap(BASE, d));
  const ajoute = apres.find((r) => r.refs?.[0] === "recap_added");
  assert.ok(ajoute, "ligne « Articles ajoutés »");
  assert.equal(ajoute.price, 30);
});

test("cleanChecklist : seules les clés de cases et la valeur true passent", () => {
  assert.deepEqual(json(L.cleanChecklist({ "phase-0-g1-0": true, "phase-5-g42-17": true })), { "phase-0-g1-0": true, "phase-5-g42-17": true });
  assert.deepEqual(json(L.cleanChecklist({ "phase-0-g1-0": false, "phase-0-g1-1": "true", "phase-0-g1-2": 1 })), {});
  assert.deepEqual(json(L.cleanChecklist({ "__proto__": true, "autre": true, "phase-x-g1-0": true, "phase-0-g1-0<script>": true })), {});
  for (const raw of [null, undefined, "x", 42, [], [true]]) assert.deepEqual(json(L.cleanChecklist(raw)), {}, JSON.stringify(raw));
});

test("ghError : chaque refus de GitHub dit quoi faire (règle commune « Design », 24/11/2026)", () => {
  // « GitHub refuse le token (erroné ou expiré). » ne disait pas quoi faire : forme « constat : action ».
  const cas = [{ status: 401 }, { status: 403 }, { status: 404 }, new TypeError("Failed to fetch"), { status: 500, message: "Server Error" }];
  for (const e of cas) assert.match(L.ghError(e), /\S : \S/, JSON.stringify(e));
});

// Signature (règle commune « Interface », 25/11/2026) : la date se lit en heure de Paris.
test("versionTexte : commit et date de Paris, version inconnue", () => {
  assert.equal(L.versionTexte("a1b2c3d", "2026-11-25T10:00:00Z"), "version a1b2c3d · 25/11/2026");
  assert.equal(L.versionTexte("a1b2c3d", "2026-12-31T23:30:00Z"), "version a1b2c3d · 01/01/2027");   // hiver : déjà le lendemain
  assert.equal(L.versionTexte("a1b2c3d", "2026-10-24T22:30:00Z"), "version a1b2c3d · 25/10/2026");   // été, UTC+2
  assert.equal(L.versionTexte("a1b2c3d", "2026-03-29T00:30:00Z"), "version a1b2c3d · 29/03/2026");   // nuit du changement d'heure
  assert.equal(L.versionTexte("", "pas une date"), "version inconnue");
  assert.equal(L.versionTexte("", "2026-11-25T10:00:00Z"), "version inconnue · 25/11/2026");
  assert.equal(L.versionTexte(undefined, undefined), "version inconnue");
});

test("estDoubleClic : deux appuis à moins de 350 ms, pas un seul ni deux trop espacés", () => {
  assert.equal(L.estDoubleClic(0, 100), false);
  assert.equal(L.estDoubleClic(1000, 1200), true);
  assert.equal(L.estDoubleClic(1000, 1349), true);
  assert.equal(L.estDoubleClic(1000, 1350), false);
  assert.equal(L.estDoubleClic(1000, 900), false);   // une horloge qui recule ne compte pas
});

const fiche = (...lignes) => ({ groupes: [{ titre: "T", lignes }] });

test("tuilesDeFiche : trois chiffres clés par type de produit, tirés des libellés de la fiche", () => {
  const cpu = fiche(["Nombre de core", "8"], ["Nombre de Threads", "16"], ["Fréquence en mode Turbo", "5.2 GHz"], ["TDP", "120 W"]);
  assert.deepEqual(json(L.tuilesDeFiche("cpu", cpu)), [{ n: "8 / 16", u: "cœurs / threads" }, { n: "5.2 GHz", u: "boost" }, { n: "120 W", u: "TDP" }]);
  const aio = fiche(["Compatibilité radiateur AIO", "Radiateur 360 mm · Radiateur 240 mm"], ["Vitesse de rotation maxi", "3000 RPM"], ["Débit d'air maxi", "77 CFM"]);
  assert.equal(L.tuilesDeFiche("aio", aio)[0].n, "360 mm");                  // le premier format, pas la phrase entière
});

test("tuilesDeFiche : une tuile absente est omise, moins de deux tuiles = aucune, produit inconnu = aucune", () => {
  assert.deepEqual(json(L.tuilesDeFiche("cpu", fiche(["TDP", "120 W"], ["Nombre de core", "8"]))), []);   // cœurs sans threads, boost absent : une seule tuile, donc aucune
  assert.deepEqual(json(L.tuilesDeFiche("cpu", fiche(["TDP", "120 W"]))), []);
  assert.deepEqual(json(L.tuilesDeFiche("clavier", fiche(["TDP", "120 W"], ["Nombre de core", "8"]))), []);
  assert.deepEqual(json(L.tuilesDeFiche("cpu", null)), []);
  assert.deepEqual(json(L.tuilesDeFiche("cpu", { groupes: "x" })), []);
});

test("nombresUnites : espaces de milliers, virgule décimale et unités collées sont reconnus", () => {
  const n = (t) => [...L.nombresUnites(t).keys()].sort();
  assert.deepEqual(n("7 450 Mo/s · 2To · 140mm · 5,2 GHz · 850W"), ["140 mm", "2 to", "5.2 ghz", "7450 mo/s", "850 w"]);
  assert.deepEqual(n("PCIe 4.0 · 8c/16t · 12V-2x6"), []);                  // pas d'unité : ignoré
  assert.deepEqual(n("2 GB de cache"), []);                                  // « GB » n'est pas « g » : le (?![a-z/]) l'empêche
});

test("ecartsFiche : un chiffre écrit à la main absent de la fiche est signalé, jamais l'inverse", () => {
  const f = fiche(["Fréquence CPU", "4.7 GHz"], ["Fréquence en mode Turbo", "5.2 GHz"], ["Vitesse en lecture", "7450 Mo/s"]);
  assert.deepEqual(json(L.ecartsFiche({ model: "Ryzen · 4.7/5.2 GHz", fiche: f })), []);
  assert.deepEqual(json(L.ecartsFiche({ model: "SSD · 7 450 Mo/s", fiche: f })), []);        // « 7 450 » = « 7450 »
  assert.deepEqual(json(L.ecartsFiche({ model: "Ryzen · 5.5 GHz", fiche: f })), ["5.5 GHz"]);
  assert.deepEqual(json(L.ecartsFiche({ model: "Écran", specs: { Dalle: "IPS · 144 Hz · 1 ms" }, fiche: f })), ["144 Hz", "1 ms"]);
  assert.deepEqual(json(L.ecartsFiche({ model: "5.5 GHz" })), []);                           // sans fiche : rien à comparer
});


test("nombresUnites : 15,0 mm vaut 15 mm, 512 Mbit vaut 64 Mo", () => {
  const cles = (x) => [...L.nombresUnites(x).keys()];
  assert.deepEqual(cles("hauteur 15,0 mm"), cles("15mm"));
  assert.deepEqual(cles("BIOS 512 Mbit"), cles("BIOS 64Mo"));
  assert.notDeepEqual(cles("15,5 mm"), cles("15 mm"));                  // un vrai écart reste un écart
});

test("tuilesDeFiche : carte mère, disque dur et écrans Xiaomi (libellés français ou anglais selon la source)", () => {
  const f = (lignes) => ({ groupes: [{ titre: "t", lignes }] });
  assert.deepEqual(json(L.tuilesDeFiche("cm", f([["Carte mère chipset", "AMD B850"], ["Socket de processeur (réceptable de processeur)", "Emplacement AM5"], ["Nombre d'emplacements M.2 (M)", "4"]]))).map(x => x.n), ["AMD B850", "Emplacement AM5", "4"]);
  assert.deepEqual(json(L.tuilesDeFiche("hdd", f([["Capacité", "5 To"], ["Cache", "128 Mo"], ["Vitesse de rotation", "5400 tr/min"]]))).map(x => x.n), ["5 To", "128 Mo", "5400 tr/min"]);
  for (const id of ["a24i", "gpro27qi"]) assert.deepEqual(json(L.tuilesDeFiche(id, f([["Refresh rate", "144Hz"], ["Resolution", "1920x1080"], ["Response time", "6ms"]]))).map(x => x.n), ["144Hz", "1920x1080", "6ms"]);
});

test("aujourd'hui est le jour de Paris, y compris les nuits de changement d'heure", () => {
  assert.equal(L.todayISO(new Date("2026-12-31T23:30:00Z")), "2027-01-01");   // hiver, UTC+1
  assert.equal(L.todayISO(new Date("2027-07-14T22:30:00Z")), "2027-07-15");   // été, UTC+2
  assert.equal(L.todayISO(new Date("2027-03-27T22:59:00Z")), "2027-03-27");   // veille du passage à l'heure d'été
  assert.equal(L.todayISO(new Date("2027-03-28T22:00:00Z")), "2027-03-29");
  assert.equal(L.todayISO(new Date("2027-10-30T22:00:00Z")), "2027-10-31");   // nuit du retour à l'heure d'hiver
  assert.equal(L.todayISO(new Date("2027-10-31T22:59:00Z")), "2027-10-31");
  assert.equal(L.horodatageParis(new Date("2027-03-28T01:00:00Z")), "20270328030000");   // 2 h n'existe pas ce matin-là
  assert.equal(L.horodatageParis(new Date("2026-12-31T23:00:00Z")), "20270101000000");   // minuit s'écrit 00, jamais 24
});

test("joursDepuis compte des jours de calendrier, sans dériver aux changements d'heure", () => {
  assert.equal(L.joursDepuis("2027-03-27", new Date("2027-03-28T22:30:00Z")), 2);
  assert.equal(L.joursDepuis("2027-10-30", new Date("2027-10-31T22:30:00Z")), 1);
  assert.equal(L.joursDepuis("2026-12-31", new Date("2026-12-31T23:30:00Z")), 1);
});

test("aucune date affichée sans le fuseau de Paris, aucun jour lu dans le fuseau de l'appareil", () => {
  assert.deepEqual(src.match(/\.get(?:FullYear|Month|Date|Day|Hours|Minutes)\(\)/g) ?? [], []);
  const formats = src.split("\n").filter((l) => /Intl\.DateTimeFormat\(|toLocale(?:Date|Time)String\(|new Date\([^)]*\)\.toLocaleString\(/.test(l) && !l.includes("Europe/Paris"));
  assert.deepEqual(formats, []);
});

test("la version est remplie à la publication : Jekyll allumé, en-tête vide, extensions coupées", () => {
  // Un .nojekyll remis ou un en-tête perdu, et la page dirait « version inconnue » pour toujours sans que rien d'autre ne casse.
  const racine = new URL("../../", import.meta.url);
  assert.equal(existsSync(new URL(".nojekyll", racine)), false);
  assert.match(readFileSync(new URL("site/version.json", racine), "utf-8"), /^---\n---\n.*site\.github\.build_revision.*site\.time/);
  const conf = readFileSync(new URL("_config.yml", racine), "utf-8");
  for (const ext of ["optional_front_matter", "readme_index", "relative_links"]) assert.match(conf, new RegExp(`^${ext}:\\n  enabled: false$`, "m"));
});
