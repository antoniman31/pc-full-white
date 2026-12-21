// Corps de carte (mix B/C) : trois chiffres clés, meilleur prix, magasins comparés, installation, alerte d'écart, deux colonnes sur PC.
import { test, expect } from "@playwright/test";
import { ouvrirOnglet } from "./nav.mjs";
import { readFileSync } from "node:fs";

const BASE = JSON.parse(readFileSync(new URL("../scraper/tests/fixtures/prices_baseline.json", import.meta.url), "utf-8"));
const fiche = (...lignes) => ({ source: "LDLC", url: "https://www.ldlc.com/fiche/PB1.html", date: "2026-12-10", groupes: [{ titre: "Caractéristiques", lignes }] });
const FICHE_CPU = fiche(["Nombre de core", "8"], ["Nombre de Threads", "16"], ["Fréquence CPU", "4.7 GHz"], ["Fréquence en mode Turbo", "5.2 GHz"], ["TDP", "120 W"]);
const offre = (retailer, price) => ({ retailer, url: "https://exemple.fr/" + retailer, price, seen: "2026-12-10" });

async function ouvrir(page, modifier = () => {}) {
  const d = structuredClone(BASE);
  const par = Object.fromEntries(d.pc_components.map((i) => [i.id, i]));
  par.cpu.model = "AMD Ryzen 7 9800X3D · 8c/16t · 4.7/5.2 GHz · AM5";
  par.cpu.fiche = FICHE_CPU;
  par.cpu.offers = [offre("Cybertek", 444.95), offre("Grosbill", 434.99), offre("TopAchat", 489.99), offre("LDLC", 499.95), offre("Fnac", 520)];
  modifier(par);
  await page.route("**/data/prices.json", (route) => route.fulfill({ json: d }));
  await page.goto("/site/");
  await expect(page.locator("#progress-cur")).not.toHaveText("—", { timeout: 10_000 });
  await ouvrirOnglet(page, "pc");
  await page.locator('[data-card="cpu"] summary').first().click();
}
const carte = (page) => page.locator('[data-card="cpu"]');

test("trois chiffres clés tirés de la fiche remplacent les pastilles du modèle", async ({ page }) => {
  await ouvrir(page);
  await expect(carte(page).locator(".tuile")).toHaveText(["8 / 16cœurs / threads", "5.2 GHzboost", "120 WTDP"]);
  await expect(carte(page).locator(".item-chips")).toHaveCount(0);
});

test("sans fiche, pas de tuiles : les pastilles du modèle restent", async ({ page }) => {
  await ouvrir(page, (p) => { delete p.cpu.fiche; });
  await expect(carte(page).locator(".tuile")).toHaveCount(0);
  await expect(carte(page).locator(".item-chips .chip").first()).toBeVisible();
});

test("meilleur prix en tête, autres magasins avec barre et écart, les suivants derrière « Voir les autres »", async ({ page }) => {
  await ouvrir(page);
  const liens = carte(page).locator("a.offer-link");
  await expect(liens).toHaveCount(5);
  await expect(liens.first()).toHaveClass(/offer-best/);
  await expect(liens.first()).toContainText("Meilleur prix");
  await expect(liens.first()).toContainText("Grosbill");
  await expect(liens.nth(1)).toContainText("+10 €");                              // Cybertek 444,95 − 434,99
  await expect(liens.nth(1)).toContainText("de plus que le moins cher");           // dit aussi aux lecteurs d'écran
  await expect(liens.nth(1).locator(".offer-bar")).toHaveCount(1);
  const plus = carte(page).locator("details.offer-more");
  await expect(plus.locator("summary")).toHaveText("Voir les 2 autres");
  await expect(plus.locator("a.offer-link")).toHaveCount(2);
  await expect(plus.locator("a.offer-link").first()).toBeHidden();
  await plus.locator("summary").click();
  await expect(plus.locator("a.offer-link").first()).toBeVisible();
  for (const l of await liens.all()) expect((await l.boundingBox())?.height ?? 48).toBeGreaterThanOrEqual(48);
  expect((await plus.locator("summary").boundingBox()).height).toBeGreaterThanOrEqual(48);
});

test("« Mon installation » montre l'annotation de l'utilisateur, échappée", async ({ page }) => {
  await ouvrir(page, (p) => { p.cpu.usage = "Slot <b>M.2_1</b>"; });
  const u = carte(page).locator(".item-usage");
  await expect(u).toHaveText("Slot <b>M.2_1</b>");
  await expect(carte(page)).toContainText("Mon installation");
});

test("un chiffre de la description absent de la fiche déclenche « description à vérifier »", async ({ page }) => {
  await ouvrir(page);
  await expect(carte(page).locator(".item-ecart")).toHaveCount(0);                  // 4.7/5.2 GHz : présents dans la fiche
  await page.goto("/site/");
  await ouvrir(page, (p) => { p.cpu.model = "AMD Ryzen 7 9800X3D · 5.5 GHz · AM5"; });
  await expect(carte(page).locator(".item-ecart")).toContainText("« 5.5 GHz » n'apparaît dans aucune ligne de la fiche");
});

test("deux colonnes sur grand écran, une seule sur téléphone", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await ouvrir(page);
  const a = await carte(page).locator(".item-col-a").boundingBox();
  const b = await carte(page).locator(".item-col-b").boundingBox();
  expect(b.x).toBeGreaterThan(a.x + a.width - 1);                                    // à droite
  await page.setViewportSize({ width: 412, height: 900 });
  // La mise en page se recalcule après le redimensionnement : on attend qu'elle soit stable
  // au lieu de mesurer tout de suite (sous charge, la mesure tombait en plein reflux).
  await expect.poll(async () => {
    const a2 = await carte(page).locator(".item-col-a").boundingBox();
    const b2 = await carte(page).locator(".item-col-b").boundingBox();
    return b2.y >= a2.y + a2.height - 1 && Math.abs(b2.x - a2.x) < 2;               // dessous, même colonne
  }).toBe(true);
});

test("aucun débordement horizontal à 360 px, texte agrandi à 200 %", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await ouvrir(page);
  await page.evaluate(() => document.documentElement.style.setProperty("font-size", "200%", "important"));   // la CSP refuse une balise <style>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
