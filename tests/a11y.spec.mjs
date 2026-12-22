// Contrôle d'accessibilité : axe-core sur chaque onglet, plus les vérifications
// qu'axe ne fait pas (taille des cibles tactiles, parcours clavier réel).
//
// Les .mjs évitent d'ajouter "type": "module" au package.json, qui changerait la
// façon dont `node --check site/app.js` interprète le fichier du site.
import { test, expect } from "@playwright/test";
import { ouvrirOnglet } from "./nav.mjs";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";

const ONGLETS = ["budget", "pc", "periph", "mobilier", "achats", "risques", "workflow", "historique", "reglages"];

// Attendre que app.js ait fini d'injecter le contenu : tant que le montant du
// hero vaut son tiret de remplissage, rien n'est rendu.
async function attendreRendu(page) {
  await page.goto("/site/");
  await expect(page.locator("#progress-cur")).not.toHaveText("—", { timeout: 10_000 });
}

test.describe("axe-core", () => {
  for (const onglet of ONGLETS) {
    test(`onglet ${onglet} sans violation`, async ({ page }) => {
      await attendreRendu(page);
      await ouvrirOnglet(page, onglet);
      await expect(page.locator(`#panel-${onglet}`)).toBeVisible();

      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

      // Message lisible en CI : sans ça, l'échec ne dit pas quelle règle a sauté.
      const resume = violations.map(v => `${v.id} (${v.nodes.length}) — ${v.help}`);
      expect(resume, resume.join("\n")).toEqual([]);
    });
  }
});

test("la checklist se coche entièrement au clavier", async ({ page }) => {
  await attendreRendu(page);
  await ouvrirOnglet(page, "workflow");

  // Déplier la première phase au clavier depuis son bouton d'en-tête.
  const entete = page.locator(".phase-header").first();
  await entete.focus();
  await expect(entete).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Enter");
  await expect(entete).toHaveAttribute("aria-expanded", "true");

  // Cocher la première case à la barre d'espace, puis décocher.
  const case1 = page.locator(".phase-card.open .check-row").first();
  await case1.focus();
  await expect(case1).toHaveAttribute("aria-checked", "false");
  await page.keyboard.press("Space");
  await expect(case1).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Space");
  await expect(case1).toHaveAttribute("aria-checked", "false");
});

test("le cochage survit à un rechargement", async ({ page }) => {
  await attendreRendu(page);
  await ouvrirOnglet(page, "workflow");
  await page.locator(".phase-header").first().click();

  const cle = await page.locator(".phase-card.open .check-row").first().getAttribute("data-key");
  await page.locator(".phase-card.open .check-row").first().click();

  await page.reload();
  await expect(page.locator("#progress-cur")).not.toHaveText("—");
  await expect(page.locator(`.check-row[data-key="${cle}"]`)).toHaveAttribute("aria-checked", "true");
});

test("les sous-onglets se parcourent aux flèches", async ({ page }) => {
  await attendreRendu(page);
  await ouvrirOnglet(page, "pc");
  const premier = page.locator('.tab[data-target="pc"]');
  await premier.focus();
  await expect(premier).toHaveAttribute("aria-selected", "true");

  await page.keyboard.press("ArrowRight");
  await expect(page.locator('.tab[data-target="periph"]')).toHaveAttribute("aria-selected", "true");
  await expect(premier).toHaveAttribute("aria-selected", "false");

  await page.keyboard.press("End");
  await expect(page.locator('.tab[data-target="mobilier"]')).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");   // boucle dans le groupe
  await expect(premier).toHaveAttribute("aria-selected", "true");
});

test("la barre de destinations marque la section courante", async ({ page }) => {
  await attendreRendu(page);
  await expect(page.locator('.dest[aria-current="page"]')).toHaveText("Budget");
  await ouvrirOnglet(page, "risques");
  await expect(page.locator('.dest[aria-current="page"]')).toHaveText("Suivi");
  await expect(page.locator(".dest")).toHaveText(["Budget", "Matériel", "Achats", "Suivi", "Réglages"]);
});

test("le bouton Retour revient à l'onglet précédent", async ({ page }) => {
  await attendreRendu(page);
  await ouvrirOnglet(page, "pc");
  await ouvrirOnglet(page, "risques");
  await expect(page).toHaveURL(/#risques$/);

  await page.goBack();   // la destination Suivi a ouvert son premier sous-onglet avant Risques
  await expect(page.locator('.tab[data-target="historique"]')).toHaveAttribute("aria-selected", "true");
  await page.goBack();
  await expect(page.locator('.tab[data-target="pc"]')).toHaveAttribute("aria-selected", "true");
});

test("toute cible interactive mesure au moins 48px", async ({ page }) => {
  await attendreRendu(page);

  const trop_petites = [];
  for (const onglet of ONGLETS) {
    await ouvrirOnglet(page, onglet);

    // Déplier les phases pour que les cases de la checklist soient mesurables.
    if (onglet === "workflow") {
      const entetes = await page.locator(".phase-header").all();
      for (const e of entetes) await e.click();
    }

    const cibles = await page.locator(
      `#panel-${onglet} button, #panel-${onglet} a[href], .tab, .dest, #theme-btn, #panel-${onglet} summary, .footer a, #print-btn`
    ).all();

    for (const cible of cibles) {
      if (!(await cible.isVisible())) continue;
      const box = await cible.boundingBox();
      if (!box) continue;
      if (box.height < 48 || box.width < 48) {
        const texte = (await cible.textContent() || "").trim().slice(0, 40);
        trop_petites.push(`[${onglet}] "${texte}" → ${Math.round(box.width)}x${Math.round(box.height)}`);
      }
    }
  }

  expect(trop_petites, trop_petites.join("\n")).toEqual([]);
});

test("aucun débordement horizontal, de 320 à 1440px", async ({ page }) => {
  const debordements = [];
  for (const largeur of [320, 360, 600, 768, 840, 1024, 1440]) {
    await page.setViewportSize({ width: largeur, height: 900 });
    await attendreRendu(page);

    for (const onglet of ONGLETS) {
      await ouvrirOnglet(page, onglet);
      if (onglet === "workflow") {
        for (const entete of await page.locator(".phase-header").all()) await entete.click();
      }
      const trop_large = await page.evaluate(() =>
        document.documentElement.scrollWidth > window.innerWidth + 1
          ? `${document.documentElement.scrollWidth}px de contenu`
          : null);
      if (trop_large) debordements.push(`${largeur}px [${onglet}] → ${trop_large}`);
    }
  }
  expect(debordements, debordements.join("\n")).toEqual([]);
});

// --- Lot 2 : conformité du CSS au système Material 3 ---------------------------
// Ces contrôles lisent la feuille de style : ils attrapent une valeur hors échelle
// dès qu'elle est écrite, sans dépendre du rendu.
const CSS = readFileSync(new URL("../site/style.css", import.meta.url), "utf-8");

test("toute taille de police passe par l'échelle typographique", () => {
  const hors_echelle = [...CSS.matchAll(/^\s*font-size:\s*([^;]+);/gm)]
    .map(m => m[1].trim())
    .filter(v => !/^var\(--(type-[a-z-]+|icon-size)\)$/.test(v));
  expect(hors_echelle, hors_echelle.join("\n")).toEqual([]);
});

test("l'échelle est en rem, par pas de 0,125 rem, sans taille sous 12 px (0,75 rem)", () => {
  const tailles = [...CSS.matchAll(/--type-[a-z-]+:\s*([^;]+);/g)].map(m => m[1].trim());
  expect(tailles.length).toBeGreaterThan(0);
  const fautives = tailles.filter(v => {
    if (v.startsWith("clamp(")) return false; // fluide par construction
    if (v === "1.125rem") return false;
    const rem = parseFloat(v);
    return !v.endsWith("rem") || rem < 0.75 || !Number.isInteger(rem * 8);
  });
  expect(fautives, fautives.join("\n")).toEqual([]);
});

test("les points de rupture sont ceux des window size classes (600 / 840 / 1200)", () => {
  const largeurs = [...CSS.matchAll(/@media[^{]*\((?:max|min)-width:\s*(\d+)px\)/g)].map(m => Number(m[1]));
  const hors_classes = largeurs.filter(w => ![599, 600, 839, 840, 1199, 1200].includes(w));
  expect(hors_classes, hors_classes.join(", ")).toEqual([]);
});

test("les éléments interactifs réagissent au survol par une couche d'état", async ({ page, isMobile }) => {
  test.skip(isMobile, "pas de survol sur un écran tactile");
  await attendreRendu(page);

  const inactif = page.locator('.dest:not(.active)').first();
  const icone = inactif.locator(".nav-ico");   // sur PC la couche d'état est sur la pastille de l'icône
  const avant = await icone.evaluate(el => getComputedStyle(el).backgroundColor);
  await inactif.hover();
  const apres = await icone.evaluate(el => getComputedStyle(el).backgroundColor);
  expect(avant).toBe("rgba(0, 0, 0, 0)");
  expect(apres).not.toBe(avant);

  // Une ligne de liste qui ne se clique pas ne doit pas réagir.
  await ouvrirOnglet(page, "pc");
  const ligne = page.locator("#pc-components-list .group-head").first();
  await ligne.hover();
  expect(await ligne.evaluate(el => getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
});

// --- Lot 3 : thème sombre ------------------------------------------------------
const fond = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const CLAIR = "rgb(247, 249, 252)";   // --paper-off en clair (refonte « filet », 23/12/2026)
const SOMBRE = "rgb(0, 0, 0)";        // noir pur (écran OLED) en sombre

test.describe("thème sombre (préférence système)", () => {
  test.use({ colorScheme: "dark" });

  test("le site suit le système sans rien avoir choisi", async ({ page }) => {
    await attendreRendu(page);
    await expect.poll(() => fond(page)).toBe(SOMBRE);
  });

  for (const onglet of ONGLETS) {
    test(`onglet ${onglet} sans violation en sombre`, async ({ page }) => {
      await attendreRendu(page);
      await ouvrirOnglet(page, onglet);
      await expect(page.locator(`#panel-${onglet}`)).toBeVisible();

      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const resume = violations.map(v => `${v.id} (${v.nodes.length}) — ${v.help}`);
      expect(resume, resume.join("\n")).toEqual([]);
    });
  }

  test("un choix manuel « clair » l'emporte sur le système", async ({ page }) => {
    await attendreRendu(page);
    const bouton = page.locator("#theme-btn");
    await bouton.click(); // auto -> clair
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect.poll(() => fond(page)).toBe(CLAIR);
  });
});

test("le bouton parcourt auto, clair, sombre, et le choix survit au rechargement", async ({ page }) => {
  await attendreRendu(page);
  const html = page.locator("html");
  const bouton = page.locator("#theme-btn");

  await expect(html).not.toHaveAttribute("data-theme", /.+/);
  await expect(bouton).toHaveAttribute("aria-label", /automatique.*clair/);

  await bouton.click();
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(bouton).toHaveAttribute("aria-label", /clair.*sombre/);
  await expect(page.locator("#theme-status")).toHaveText("Thème clair");

  await bouton.click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect.poll(() => fond(page)).toBe(SOMBRE);

  await page.reload();
  await expect(page.locator("#progress-cur")).not.toHaveText("—");
  await expect(html).toHaveAttribute("data-theme", "dark");

  await page.locator("#theme-btn").click(); // retour en auto
  await expect(html).not.toHaveAttribute("data-theme", /.+/);
  await page.reload();
  await expect(html).not.toHaveAttribute("data-theme", /.+/);
});

test("le bouton de thème s'active au clavier", async ({ page }) => {
  await attendreRendu(page);
  await page.locator("#theme-btn").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.keyboard.press("Space");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("l'impression repasse en clair même en thème sombre", async ({ page }) => {
  await attendreRendu(page);
  await page.locator("#theme-btn").click();
  await page.locator("#theme-btn").click(); // sombre
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ media: "print" });
  await expect.poll(() => fond(page)).toBe("rgb(255, 255, 255)");
});

test("la liste d'onglets garde une largeur utilisable de 600 à 1440px", async ({ page }) => {
  // La pastille de vérification (~370px) l'écrasait à moins de 150px : sept onglets
  // dans une fenêtre où l'on n'en voyait pas deux.
  const trop_etroits = [];
  for (const largeur of [600, 768, 840, 1024, 1199, 1200, 1440]) {
    await page.setViewportSize({ width: largeur, height: 900 });
    await attendreRendu(page);
    await ouvrirOnglet(page, "pc");
    const w = await page.locator(".tabs").evaluate(el => el.clientWidth);
    if (w < 300) trop_etroits.push(`${largeur}px → liste d'onglets large de ${w}px`);
  }
  expect(trop_etroits, trop_etroits.join("\n")).toEqual([]);
});

// --- Lot 4 : parité de contenu avec les PDF -----------------------------------
// Jeu de données FIGÉ pour les tests qui vérifient des montants : les prix réels changent à chaque
// relevé, et un test qui attend « 4 699 € » rougirait la CI de chaque Pull Request de relevé.
// Les tests d'accessibilité (axe, tailles, clavier) restent, eux, sur les vraies données.
const DONNEES_FIGEES = JSON.parse(readFileSync(new URL("../scraper/tests/fixtures/prices_baseline.json", import.meta.url), "utf-8"));
const donneesFigees = (page, modifier = (d) => d) =>
  page.route("**/data/prices.json", (route) => route.fulfill({ json: modifier(structuredClone(DONNEES_FIGEES)) }));

const aller = async (page, onglet) => {
  await attendreRendu(page);
  await ouvrirOnglet(page, onglet);
};

test("le haut de page montre la barre segmentée, les tuiles, les cartes 2026/2027 et la marge PC", async ({ page }) => {
  await donneesFigees(page);
  await attendreRendu(page);
  const barre = page.locator("#seg-bar");
  await expect(barre).toHaveAttribute("role", "img");
  await expect(barre).toHaveAttribute("aria-label", /Reste à acheter.*limite.*PC.*Périphériques.*Mobilier/);
  await expect(page.locator("#seg-bar .seg")).toHaveCount(3);
  await expect(page.locator("#seg-legend li")).toHaveCount(3);
  await expect(page.locator("#seg-limit-label")).toContainText("limite");
  await expect(page.locator(".stat-tile")).toHaveCount(4);

  await expect(page.locator(".timeline-card")).toHaveCount(2);
  await expect(page.locator("#timeline")).toContainText("Bureau + Mobilier");
  await expect(page.locator("#timeline")).toContainText("PC + Périphériques");
  await expect(page.locator("#stat-pcmargin")).toContainText("224");
});

test("l'ordre d'achat liste quatre étapes dans l'onglet Budget", async ({ page }) => {
  await attendreRendu(page);
  // Les cornières (récupérées au travail) ne servent plus depuis le bureau UTESPELARE à cadre métal : le bureau ouvre la liste.
  await expect(page.locator("#purchase-order li")).toHaveCount(4);
  await expect(page.locator("#purchase-order li").first()).toContainText("Bureau IKEA");
});

test("le récap des achats totalise le reste à acheter", async ({ page }) => {
  await donneesFigees(page);
  await aller(page, "historique");
  await expect(page.locator("#recap-title")).toContainText(/4.?699/);
  await expect(page.locator("#recap-body .recap-row")).toHaveCount(9);
  await expect(page.locator("#recap-body .recap-total")).toHaveCount(1);
  await expect(page.locator("#bought-title")).toContainText(/421/);
  await expect(page.locator("#levers")).toContainText("GPU Eagle ICE −159 €");
  await expect(page.locator("#levers")).toContainText("CPU +25 €");
});

test("l'historique détaillé a une colonne par relevé et le bon total", async ({ page }) => {
  await donneesFigees(page);
  await aller(page, "historique");
  await page.locator('[data-hist-view="heat"]').click();
  // Composant + 8 relevés + Évolution
  await expect(page.locator("#history-head th")).toHaveCount(10);
  await expect(page.locator("#history-components-body tr")).toHaveCount(10); // 9 composants + total
  const total = page.locator("#history-components-body tr.total-row");
  await expect(total).toContainText(/3.?249/);
  await expect(total).toContainText(/3.?551/);
  await expect(total).toContainText("+302");
  await expect(page.locator("#history-components-body")).toContainText("introuvable");
});

test("les notes de vérification citent sources, risque principal et priorité", async ({ page }) => {
  await aller(page, "historique");
  const v = page.locator("#verification");
  await expect(v).toContainText("LDLC");
  await expect(v).toContainText("Risque principal");
  await expect(v).toContainText("Priorité actuelle");
  await expect(v).toContainText("Veille GPU");
});

test("le stockage affiche le 990 PRO à 2 To et un total cohérent", async ({ page }) => {
  await aller(page, "pc");
  await expect(page.locator("#stockage-title")).toHaveText("Stockage — ~9 To");
  await expect(page.locator("#stockage-table-body tr").first()).toContainText("2 To");
  await expect(page.locator("#stockage-smart-th")).toContainText("04/05/2026");
  await expect(page.locator("#stockage-warning")).toContainText("SMR");
  await expect(page.locator("#stockage-tip")).toContainText("SATA 2");
  await expect(page.locator("#airflow-summary")).toContainText("6E/4S");
  await expect(page.locator("#airflow-note")).toContainText("Pression positive");
});

test("les périphériques ont des caractéristiques dépliables au clavier", async ({ page }) => {
  await aller(page, "periph");
  await expect(page.locator("#screens-note")).toContainText("aucun câble à acheter");
  const resume = page.locator("#periph-list .item-card summary").first();
  await resume.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#periph-list details[open]")).toHaveCount(1);
  await expect(page.locator("#periph-list")).toContainText("36 Ω");
  await expect(page.locator("#periph-list")).toContainText("480×854");
});

test("le workflow porte pièges, dépannage, achat groupé et fin de montage", async ({ page }) => {
  await aller(page, "workflow");
  await expect(page.locator("#workflow-subtitle")).toContainText("Mai-Juin 2027");
  await expect(page.locator("#phase-list")).toContainText("Achat groupé conseillé");
  await expect(page.locator("#phase-list")).toContainText("Pièges courants");
  await expect(page.locator("#phase-list")).toContainText("BSOD pendant OCCT");
  await expect(page.locator("#phase-list")).toContainText("Sonar");
  await expect(page.locator("#workflow-finale")).toContainText("Setup terminé");
  await expect(page.locator("#workflow-finale")).toContainText("Photos pour l'historique");
  await expect(page.locator("#workflow-finale")).toContainText("Rangement backup voyage");
});

// --- Polices auto-hébergées ----------------------------------------------------
test("aucune requête vers un tiers : tout est servi par le site", async ({ page }) => {
  const externes = [];
  page.on("request", (r) => {
    const hote = new URL(r.url()).hostname;
    if (hote !== "127.0.0.1" && hote !== "localhost") externes.push(r.url());
  });
  await attendreRendu(page);
  for (const onglet of ONGLETS) await ouvrirOnglet(page, onglet);
  expect(externes, externes.join("\n")).toEqual([]);
});

test("les trois polices se chargent depuis le site", async ({ page }) => {
  await attendreRendu(page);
  const chargees = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/["']/g, ""));
  });
  expect(chargees).toEqual(expect.arrayContaining(["Inter", "Space Grotesk", "JetBrains Mono"]));
});

test("la note de l'historique affiche le prochain passage et le bilan du dernier relevé", async ({ page }) => {
  // On injecte ce que le scraper écrit (meta.last_run, next_verification en date complète).
  await page.route("**/data/prices.json", async (route) => {
    const reponse = await route.fetch();
    const data = await reponse.json();
    data.meta.next_verification = "2026-11-15";
    data.meta.last_run = { date: "2026-11-01", tracked: 29, verified: 12, updated: 3 };
    await route.fulfill({ response: reponse, json: data });
  });
  await aller(page, "historique");
  const note = page.locator("#history-note");
  await expect(note).toContainText("Prochain : 15 nov.");
  await expect(note).toContainText("Dernier relevé : 1 nov. · 12 prix vérifiés sur 29, 3 mis à jour");
});

test.describe("liens « Où acheter »", () => {
  // On injecte ce que le scraper écrit (offers) : sans relevé réel, le site n'en a pas encore.
  const offres = [
    { retailer: "LDLC", url: "https://www.ldlc.com/fiche/PB00000000.html", price: 396, seen: "2026-11-01" },
    { retailer: "Materiel.net", url: "https://www.materiel.net/produit/x.html", price: 389.9, seen: "2026-11-01" },
    { retailer: "Fnac", url: "https://www.fnac.com/produit/x", price: null },
  ];
  test.beforeEach(async ({ page }) => {
    await donneesFigees(page, (data) => {
      data.pc_components.find(c => c.id === "cpu").offers = offres;
      return data;
    });
  });

  test("liens triés par prix, ouverts dans un nouvel onglet, cibles de 48px", async ({ page }) => {
    await aller(page, "pc");
    const bloc = page.locator("#panel-pc .item-offers");
    await expect(bloc).toHaveCount(1);
    await page.locator('#panel-pc [data-card="cpu"] summary').click();
    const liens = bloc.locator("a.offer-link");
    await expect(liens).toHaveCount(3);
    await expect(liens.first()).toHaveAttribute("href", offres[1].url);   // le moins cher d'abord
    await expect(liens.last()).toContainText("prix sur le site");        // sans prix : en dernier
    for (const lien of await liens.all()) {
      await expect(lien).toHaveAttribute("target", "_blank");
      await expect(lien).toHaveAttribute("rel", /noopener/);
      expect((await lien.boundingBox()).height).toBeGreaterThanOrEqual(48);
    }
    await expect(liens.first()).toContainText("s'ouvre dans un nouvel onglet");
  });

  for (const theme of ["light", "dark"]) {
    test(`sans violation axe (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await aller(page, "pc");
      await page.locator('#panel-pc [data-card="cpu"] summary').click();
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      const resume = violations.map(v => `${v.id} (${v.nodes.length}) — ${v.help}`);
      expect(resume, resume.join("\n")).toEqual([]);
    });
  }
});

test("le bloc budget n'est visible que dans l'onglet Budget", async ({ page }) => {
  await attendreRendu(page);
  await expect(page.locator(".hero")).toBeVisible();
  for (const onglet of ["pc", "periph", "mobilier", "risques", "workflow", "historique"]) {
    await ouvrirOnglet(page, onglet);
    await expect(page.locator(".hero")).toBeHidden();
  }
});

test("PC, Périphériques et Mobilier s'ouvrent sur un résumé de l'onglet", async ({ page }) => {
  await attendreRendu(page);
  for (const onglet of ["pc", "periph", "mobilier"]) {
    await ouvrirOnglet(page, onglet);
    await expect(page.locator(`#hero-${onglet}`)).toContainText(/\d.*€/);   // le reste à acheter, en grand dans la carte héros
    await expect(page.locator(`#summary-${onglet}`)).toContainText(/à acheter · \d+ achetés? sur \d+/);
  }
});

test("les articles se regroupent en « À acheter » et « Acheté », chaque carte se déplie au clavier", async ({ page }) => {
  await donneesFigees(page);
  await aller(page, "pc");
  await expect(page.locator("#pc-components-list .group-title").first()).toContainText(/À acheter \(\d+\)/);
  const carte = page.locator('#pc-components-list [data-card="cpu"]');
  await expect(carte).not.toHaveAttribute("open", "");
  await carte.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(carte).toHaveAttribute("open", "");
  await expect(carte.locator(".item-note")).toBeVisible();
  // Une carte dépliée le reste quand le budget se recalcule.
  await page.locator('[data-buy-toggle="cpu"]').click();
  await page.getByRole("button", { name: "Annuler" }).click();
  await expect(carte).toHaveAttribute("open", "");
});

test("la ligne repliée garde nom, modèle abrégé et prix sur une seule ligne", async ({ page }) => {
  await donneesFigees(page);
  await aller(page, "pc");
  const tete = page.locator('#pc-components-list [data-card="cpu"] summary');
  await expect(tete.locator(".item-name")).toContainText("CPU");
  await expect(tete.locator(".item-price")).toContainText("€");
  expect((await tete.boundingBox()).height).toBeLessThan(90);
});

test("la ligne d'un article montre sa variation depuis le relevé précédent", async ({ page }) => {
  await donneesFigees(page, (data) => {
    const cpu = data.pc_components.find(c => c.id === "cpu");
    cpu.price = 450;
    const comp = data.price_history_components.find(c => c.refs && c.refs.length === 1 && c.refs[0] === "cpu");
    comp.series = [...comp.series.slice(0, -3), 400, null, 450]; // précédent = 400 € (le null est ignoré), actuel = 450 €
    return data;
  });
  await aller(page, "pc");
  const delta = page.locator('#pc-components-list [data-card="cpu"] summary .item-delta');
  await expect(delta).toContainText("+50 €");
  await expect(delta.locator("svg use").first()).toHaveAttribute("href", "#i-up");
  await expect(delta).toContainText("en hausse de 50 € depuis le relevé précédent");
  // Un article dont le prix a peu bougé, ou sans ligne d'historique propre, n'affiche rien.
  await expect(page.locator('#pc-components-list [data-card="hdd"] .item-delta')).toHaveCount(0);
});

test("aucune taille de police en ligne dans la page ni dans le script", () => {
  const sources = ["../site/index.html", "../site/app.js"].map(f => [f, readFileSync(new URL(f, import.meta.url), "utf-8")]);
  const fautifs = sources.filter(([, txt]) => /style="[^"]*font-size/.test(txt)).map(([f]) => f);
  expect(fautifs, "style=\"font-size\" en ligne : " + fautifs.join(", ")).toEqual([]);
});

test("les règles utilisent les rôles de surface Material 3, pas les anciens noms", () => {
  const apres_root = CSS.slice(CSS.indexOf("--touch-min"));
  const regles = apres_root.slice(apres_root.indexOf("\n}\n"));
  const anciens = [...regles.matchAll(/var\(--(paper-off|paper-line|paper|ink-soft|ink|am31-blue-dark|am31-blue-pale)\)/g)].map(m => m[0]);
  expect(anciens, anciens.slice(0, 10).join(", ")).toEqual([]);
});

test.describe("thème sombre : fond de page noir pur pour écran OLED, cartes teintées", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => { try { localStorage.setItem("pcfw-theme", "dark"); } catch { /* ignoré */ } });
  });

  test("le fond de page est noir pur, la barre du navigateur aussi, les cartes sont à peine plus claires", async ({ page }) => {
    await attendreRendu(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect.poll(() => fond(page)).toBe("rgb(0, 0, 0)");
    // Depuis la refonte « filet », une carte n'est pas noire pur : elle est à peine plus claire que le fond (--paper) et délimitée par son filet.
    expect(await page.locator(".fold > summary").first().evaluate(el => getComputedStyle(el).backgroundColor)).toBe("rgb(11, 11, 18)");
    // La carte héros du Budget est une carte comme les autres, mise en avant par un filet bleu (--primary en sombre : #8db8ff).
    expect(await page.locator(".progress-card").evaluate(el => getComputedStyle(el).borderTopColor)).toBe("rgb(141, 184, 255)");
    expect(await page.locator('meta[name="theme-color"]').getAttribute("content")).toBe("rgb(0, 0, 0)");
  });

  test("les cartes restent délimitées par un contour visible", async ({ page }) => {
    await attendreRendu(page);
    const bord = await page.locator(".fold > summary").first().evaluate(el => getComputedStyle(el).borderTopColor);
    expect(bord).not.toBe("rgb(0, 0, 0)");
  });

  test("l'impression repasse en clair", async ({ page }) => {
    await attendreRendu(page);
    await page.emulateMedia({ media: "print" });
    await expect.poll(() => fond(page)).toBe("rgb(255, 255, 255)");
  });
});

test("l'ancien choix « oled » enregistré devient « sombre »", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("pcfw-theme", "oled"); } catch { /* ignoré */ } });
  await attendreRendu(page);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await ouvrirOnglet(page, "reglages");
  await expect(page.locator('[data-theme-choice="dark"]')).toHaveAttribute("aria-checked", "true");
});

test("en Auto, un système sombre donne le noir pur", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await attendreRendu(page);
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
  await expect.poll(() => fond(page)).toBe("rgb(0, 0, 0)");
});

test("la page garde un titre de niveau 1 dans tous les onglets", async ({ page }) => {
  await attendreRendu(page);
  for (const onglet of ONGLETS) {
    await ouvrirOnglet(page, onglet);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  }
});

test("la bordure de focus ne change pas la forme des boutons", async ({ page }) => {
  await attendreRendu(page);
  await ouvrirOnglet(page, "pc");
  const tab = page.locator('.tab[data-target="pc"]');
  const avant = await tab.evaluate(el => getComputedStyle(el).borderTopLeftRadius);
  await tab.focus();
  await page.keyboard.press("Tab");
  await tab.focus();
  expect(await tab.evaluate(el => getComputedStyle(el).borderTopLeftRadius)).toBe(avant);
});

test("les boutons radio répondent aux flèches et Tab n'entre que sur le choix coché", async ({ page }) => {
  await page.goto("/site/");
  await expect(page.locator("#progress-cur")).not.toHaveText("—", { timeout: 10_000 });
  for (const [onglet, groupe] of [["reglages", '[role="radiogroup"][aria-label="Thème"]'], ["historique", "#hist-view"]]) {
    await ouvrirOnglet(page, onglet);
    const radios = page.locator(`${groupe} [role="radio"]`);
    const n = await radios.count();
    const etat = () => radios.evaluateAll(l => l.map(b => [b.getAttribute("aria-checked") === "true", b.tabIndex === 0, b === document.activeElement]));
    await page.locator(`${groupe} [aria-checked="true"]`).focus();
    const depart = (await etat()).findIndex(e => e[0]);
    for (const [touche, pas] of [["ArrowRight", 1], ["ArrowDown", 1], ["ArrowLeft", -1], ["ArrowUp", -1], ["ArrowLeft", -1]]) {
      const avant = (await etat()).findIndex(e => e[2]);
      await page.keyboard.press(touche);
      const attendu = (avant + pas + n) % n;
      expect(await etat(), `${onglet}, ${touche}`).toEqual(Array.from({ length: n }, (_, i) => Array(3).fill(i === attendu)));
    }
    expect(depart).toBeGreaterThanOrEqual(0);
  }
});
