// Fraîcheur du prix affiché : date de l'offre la moins chère, alerte si ancien ou une seule boutique.
import { test, expect } from "@playwright/test";
import { ouvrirOnglet } from "./nav.mjs";
import { readFileSync } from "node:fs";

const BASE = JSON.parse(readFileSync(new URL("../scraper/tests/fixtures/prices_baseline.json", import.meta.url), "utf-8"));
const offre = (retailer, price, seen) => ({ retailer, url: "https://exemple.fr/" + retailer, price, seen });

// Trois articles : cpu (2 boutiques, récent), cm (1 boutique), ram (2 boutiques, ancien). Date du jour figée au 2026-10-23.
async function ouvrir(page, modifier = () => {}) {
  const d = structuredClone(BASE);
  const par = Object.fromEntries(d.pc_components.map((i) => [i.id, i]));
  par.cpu.offers = [offre("LDLC", 450, "2026-10-21"), offre("TopAchat", 444, "2026-10-22")];
  par.cm.offers = [offre("Amazon.fr", 280, "2026-10-22")];
  par.ram.offers = [offre("LDLC", 620, "2026-10-10"), offre("Grosbill", 610, "2026-10-12")];
  modifier(par);
  await page.route("**/data/prices.json", (route) => route.fulfill({ json: d }));
  await page.clock.setFixedTime(new Date("2026-10-23T12:00:00"));
  await page.goto("/site/");
  await expect(page.locator("#progress-cur")).not.toHaveText("—", { timeout: 10_000 });
  await ouvrirOnglet(page, "pc");
}
const fresh = (page, id) => page.locator(`[data-card="${id}"] .item-fresh`);

test("un prix récent confirmé par deux boutiques montre sa date, sans alerte", async ({ page }) => {
  await ouvrir(page);
  await expect(fresh(page, "cpu")).toHaveText("relevé le 22/10");
  await expect(fresh(page, "cpu")).not.toHaveClass(/warn/);
});

test("une seule boutique : alerte « 1 source »", async ({ page }) => {
  await ouvrir(page);
  await expect(fresh(page, "cm")).toContainText("1 source");
  await expect(fresh(page, "cm")).toHaveClass(/warn/);
  await expect(fresh(page, "cm")).toContainText("prix à vérifier");   // dit aussi aux lecteurs d'écran
});

test("un prix de plus de 7 jours : alerte avec l'âge en jours", async ({ page }) => {
  await ouvrir(page);
  await expect(fresh(page, "ram")).toContainText("il y a 11 j");
  await expect(fresh(page, "ram")).toHaveClass(/warn/);
});

test("pas de mention pour un article sans offre datée", async ({ page }) => {
  await ouvrir(page);
  await expect(fresh(page, "gpu")).toHaveCount(0);   // aucune offre dans les données
});

// --- État de vérification écrit par le relevé (item.verif) : il prime sur la déduction par les offres ---

test("un article vérifié au dernier relevé le dit, même si son offre est ancienne", async ({ page }) => {
  await ouvrir(page, (par) => { par.ram.verif = { date: "2026-12-08", etat: "verifie" }; });
  await expect(fresh(page, "ram")).toHaveText("vérifié le 08/12");
  await expect(fresh(page, "ram")).not.toHaveClass(/warn/);
});

test("un prix non confirmé est signalé avec sa raison dans la carte dépliée", async ({ page }) => {
  await ouvrir(page, (par) => { par.cpu.verif = { date: "2026-12-08", etat: "a_confirmer", raison: "1 source valide sur 2 requises" }; });
  await expect(fresh(page, "cpu")).toContainText("non confirmé le 08/12");
  await expect(fresh(page, "cpu")).toHaveClass(/warn/);
  await expect(fresh(page, "cpu")).toContainText("prix à vérifier");   // dit aussi aux lecteurs d'écran
  await page.locator('[data-card="cpu"] summary').click();
  await expect(page.locator('[data-card="cpu"] .item-verif')).toContainText("1 source valide sur 2 requises");
});

test("sans réponse et sans source ont chacun leur mention", async ({ page }) => {
  await ouvrir(page, (par) => {
    par.ram.verif = { date: "2026-12-08", etat: "sans_reponse", raison: "aucune source exploitable" };
    par.cm.verif = { date: "2026-12-08", etat: "sans_source" };
  });
  await expect(fresh(page, "ram")).toContainText("sans réponse le 08/12");
  await expect(fresh(page, "ram")).toHaveClass(/warn/);
  await expect(fresh(page, "cm")).toHaveText("estimation, non suivie");
  await expect(fresh(page, "cm")).not.toHaveClass(/warn/);
});

test("un état de vérification invalide est ignoré et la raison est affichée comme du texte", async ({ page }) => {
  await ouvrir(page, (par) => {
    par.ram.verif = { date: "2026-12-08", etat: "<b>x</b>" };                       // état inconnu : on retombe sur les offres
    par.cpu.verif = { date: "2026-12-08", etat: "a_confirmer", raison: "<img src=x onerror=\"window.__pwned=1\">" };
  });
  await expect(fresh(page, "ram")).toContainText("il y a 11 j");                    // comportement d'avant
  await page.locator('[data-card="cpu"] summary').click();
  await expect(page.locator('[data-card="cpu"] .item-verif')).toContainText("<img src=x");
  expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
});

test("les mentions de vérification les plus longues ne font pas déborder les cartes (360 px, texte à 200 %)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const st = document.createElement("style");
      st.textContent = "html { font-size: 200% !important; }";
      document.head.appendChild(st);
    });
  });
  await ouvrir(page, (par) => {
    par.cpu.verif = { date: "2026-12-08", etat: "a_confirmer", raison: "1 source valide sur 2 requises" };
    par.cm.verif = { date: "2026-12-08", etat: "sans_reponse", raison: "aucune source exploitable" };
    par.ram.verif = { date: "2026-12-08", etat: "sans_source" };
    par.gpu.offers = [offre("Amazon.fr", 1400, "2026-10-01")];                     // sans état : mention « il y a 53 j · 1 source »
  });
  const r = await page.locator("#panel-pc").evaluate((el) => {
    const hors = [];
    for (const tete of el.querySelectorAll(".item-head")) {
      const t = tete.getBoundingClientRect(), c = tete.querySelector(".chev").getBoundingClientRect();
      if (c.right > t.right + 1 || c.left < t.left - 1) hors.push(tete.querySelector(".item-name").textContent.trim().slice(0, 20));
    }
    return { hors, debordement: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  expect(r.hors, "chevron hors de sa ligne").toEqual([]);
  expect(r.debordement).toBeLessThanOrEqual(0);
});
