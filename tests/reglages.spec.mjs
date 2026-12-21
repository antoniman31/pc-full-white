// Onglet Réglages : envoi GitHub, changements locaux, thème, relevé, impression, notes de vérification.
import { test, expect } from "@playwright/test";
import { ouvrirOnglet } from "./nav.mjs";
import { readFileSync } from "node:fs";

const BASE = JSON.parse(readFileSync(new URL("../scraper/tests/fixtures/prices_baseline.json", import.meta.url), "utf-8"));

async function ouvrir(page) {
  await page.route("**/data/prices.json", (route) => route.fulfill({ json: structuredClone(BASE) }));
  await page.goto("/site/");
  await expect(page.locator("#progress-cur")).not.toHaveText("—", { timeout: 10_000 });
}

test("Réglages est le dernier onglet et regroupe les réglages", async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator(".tab").last()).toHaveAttribute("data-target", "reglages");
  await ouvrirOnglet(page, "reglages");
  const panneau = page.locator("#panel-reglages");
  await expect(panneau.getByRole("heading", { name: "Envoyer vers le dépôt" })).toBeVisible();
  await expect(panneau.getByRole("heading", { name: "Mes changements sur cet appareil" })).toBeVisible();
  await expect(panneau.getByRole("heading", { name: "Apparence" })).toBeVisible();
  await expect(panneau.getByRole("heading", { name: "Relevé des prix" })).toBeVisible();
  await expect(panneau.locator("#fold-verification summary")).toContainText("Notes de vérification");
  await expect(panneau.locator("#print-btn")).toBeVisible();
});

// Règle commune « Interface » : Réglages se termine par la mention et la version publiée. Jekyll remplit site/version.json à la
// publication ; la page ne demande donc rien à GitHub (audit du 21/12/2026).
test("À propos : mention et version lues dans version.json, à l'heure de Paris, sans requête vers GitHub", async ({ page }) => {
  const versGitHub = [];
  await page.route("https://api.github.com/**", (route) => { versGitHub.push(route.request().url()); return route.fulfill({ status: 200, json: [] }); });
  await page.route("**/version.json", (route) => route.fulfill({ status: 200, json: { commit: "a1b2c3d4e5f6", date: "2026-12-31T23:30:00+00:00" } }));
  await ouvrir(page);
  await ouvrirOnglet(page, "reglages");
  await expect(page.locator(".signature__texte")).toHaveText("Fait par AntoniMan31/Claude Code");
  await expect(page.locator("#mention-version")).toHaveText("version a1b2c3d · 01/01/2027");
  expect(versGitHub).toEqual([]);
});

test("À propos : « version inconnue » si le fichier manque ou n'est pas rempli", async ({ page }) => {
  for (const reponse of [{ status: 404, body: "" }, { status: 200, body: '---\n---\n{"commit":"{{ site.github.build_revision }}"}' }]) {
    await page.unroute("**/version.json");
    await page.route("**/version.json", (route) => route.fulfill(reponse));
    await ouvrir(page);
    await ouvrirOnglet(page, "reglages");
    await expect(page.locator("#mention-version")).toHaveText("version inconnue");
  }
});

// Le logo AM.31 : un vrai bouton de 48 px ; un double clic alterne la couleur du site et le bleu d'origine, un seul appui ne change rien,
// rien n'est mémorisé (choix d'Antoni, 25/11/2026).
test("Logo AM.31 : bouton de 48 px, un double clic alterne la couleur et le bleu d'origine", async ({ page }) => {
  await ouvrir(page);
  await ouvrirOnglet(page, "reglages");
  const logo = page.locator("button.am31");
  await expect(logo).toHaveCount(1);
  const boite = await logo.boundingBox();
  expect(boite.height).toBeGreaterThanOrEqual(47.5);
  expect(boite.width).toBeGreaterThanOrEqual(47.5);
  await expect(logo).toHaveAttribute("data-couleur", "app");
  await logo.click();
  await expect(logo).toHaveAttribute("data-couleur", "app");
  await page.waitForTimeout(450);
  await logo.dblclick();
  await expect(logo).toHaveAttribute("data-couleur", "origine");
  await page.waitForTimeout(450);
  await logo.dblclick();
  await expect(logo).toHaveAttribute("data-couleur", "app");
  await page.reload();
  await expect(page.locator("#progress-cur")).not.toHaveText("—", { timeout: 10_000 });
  await ouvrirOnglet(page, "reglages");
  await expect(page.locator("button.am31")).toHaveAttribute("data-couleur", "app");
});

test("Budget n'a plus ni titre visible, ni phrase, ni panneau des changements", async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator("#panel-budget #local-panel")).toHaveCount(0);
  await expect(page.locator("#panel-budget")).not.toContainText("Le budget se suit sur ce qu'il reste à acheter");
  await expect(page.locator("#panel-budget .hero-eyebrow")).toBeVisible();
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toHaveClass(/sr-only/);
});

test("le thème se choisit dans Réglages et reste synchronisé avec l'icône du haut", async ({ page }) => {
  await ouvrir(page);
  await ouvrirOnglet(page, "reglages");
  await expect(page.locator('[data-theme-choice="auto"]')).toHaveAttribute("aria-checked", "true");
  await page.locator('[data-theme-choice="dark"]').click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator('[data-theme-choice="dark"]')).toHaveAttribute("aria-checked", "true");
  await expect(page.locator('[data-theme-choice="auto"]')).toHaveAttribute("aria-checked", "false");
  await page.locator("#theme-btn").click(); // sombre -> auto
  await expect(page.locator('[data-theme-choice="auto"]')).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
  await page.locator('[data-theme-choice="light"]').click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("le relevé indique les dates et l'usage SerpApi", async ({ page }) => {
  await ouvrir(page);
  await ouvrirOnglet(page, "reglages");
  const info = page.locator("#releve-info");
  await expect(info).toContainText("Dernière mise à jour des prix");
  await expect(info).toContainText("Prochain relevé");
});

test("l'impression n'inclut pas l'onglet Réglages", async ({ page }) => {
  await ouvrir(page);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#panel-reglages")).toBeHidden();
  await expect(page.locator("#panel-budget")).toBeVisible();
});
