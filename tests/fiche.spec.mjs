// Fiche technique complète : repliée par défaut, texte du web toujours échappé, absence dite clairement.
import { test, expect } from "@playwright/test";
import { ouvrirOnglet } from "./nav.mjs";
import { readFileSync } from "node:fs";

const BASE = JSON.parse(readFileSync(new URL("../scraper/tests/fixtures/prices_baseline.json", import.meta.url), "utf-8"));
const fiche = (groupes, url = "https://www.ldlc.com/fiche/PB1.html") => ({ source: "LDLC", url, date: "2026-12-10", groupes });

async function ouvrir(page, modifier) {
  const d = structuredClone(BASE);
  modifier(Object.fromEntries(d.pc_components.map((i) => [i.id, i])));
  await page.route("**/data/prices.json", (route) => route.fulfill({ json: d }));
  await page.goto("/site/");
  await expect(page.locator("#progress-cur")).not.toHaveText("—", { timeout: 10_000 });
  await ouvrirOnglet(page, "pc");
  await page.locator('[data-card="cpu"] summary').first().click();
}

test("la fiche est repliée avec son nombre de lignes, et se déplie en groupes lisibles", async ({ page }) => {
  await ouvrir(page, (p) => { p.cpu.fiche = fiche([
    { titre: "Architecture", lignes: [["TDP", "120 W"], ["Cache L3", "96 Mo"]] },
    { titre: "Contrôleur mémoire", lignes: [["Contrôleur mémoire", "DDR5"]] }]); });
  const f = page.locator('[data-card="cpu"] details.fiche');
  await expect(f.locator("summary")).toHaveText("Fiche technique complète · 3 lignes");
  await expect(f).not.toHaveAttribute("open", "");
  await f.locator("summary").click();
  await expect(f.locator(".fiche-grp")).toHaveText(["Architecture", "Contrôleur mémoire"]);
  await expect(f.locator(".spec-row").first()).toContainText("TDP");
  await expect(f.locator(".spec-row").first()).toContainText("120 W");
  await expect(f).toContainText("Fiche LDLC lue le 10 décembre 2026");
  await expect(f.locator("a")).toHaveAttribute("href", "https://www.ldlc.com/fiche/PB1.html");
});

test("le texte venu du web est échappé et une adresse non https n'est pas reprise", async ({ page }) => {
  await ouvrir(page, (p) => { p.cpu.fiche = fiche([{ titre: "<img src=x onerror=window.__pwn=1>", lignes: [["<b>k</b>", "<script>window.__pwn=1</script>"]] }], "javascript:window.__pwn=1"); });
  const f = page.locator('[data-card="cpu"] details.fiche');
  await f.locator("summary").click();
  await expect(f.locator(".fiche-grp")).toHaveText("<img src=x onerror=window.__pwn=1>");
  await expect(f.locator(".spec-k")).toHaveText("<b>k</b>");
  await expect(f.locator("a")).toHaveCount(0);
  expect(await page.evaluate(() => window.__pwn)).toBeUndefined();
});

test("sans fiche, la carte le dit et propose la page d'une boutique", async ({ page }) => {
  await ouvrir(page, (p) => {
    delete p.cpu.fiche;
    p.cpu.offers = [{ retailer: "Google", url: "https://www.google.fr/search?q=x", price: 450, seen: "2026-12-10" },
                    { retailer: "Grosbill", url: "https://exemple.fr/cpu", price: 460, seen: "2026-12-10" }];
  });
  const a = page.locator('[data-card="cpu"] .fiche-absente');
  await expect(a).toContainText("Fiche technique non lue.");
  await expect(a.locator("a")).toHaveAttribute("href", "https://exemple.fr/cpu");   // pas la recherche Google
  await expect(page.locator('[data-card="cpu"] details.fiche')).toHaveCount(0);
});

test("une fiche saisie à la main le dit, et n'offre un lien que si elle cite une adresse https", async ({ page }) => {
  await ouvrir(page, (p) => { p.cpu.fiche = { source: "l'intitulé du produit", manuelle: true, date: "2026-12-10",
    groupes: [{ titre: "Produit", lignes: [["Marque", "AMD"]] }] }; });
  const f = page.locator('[data-card="cpu"] details.fiche');
  await f.locator("summary").click();
  await expect(f).toContainText("Fiche saisie à la main le 10 décembre 2026, d'après l'intitulé du produit.");
  await expect(f).not.toContainText("lue le");
  await expect(f.locator("a")).toHaveCount(0);
});

test("le résumé de la fiche est une vraie zone tactile de 48 px et les valeurs longues ne débordent pas", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await ouvrir(page, (p) => { p.cpu.fiche = fiche([{ titre: "Compatibilité", lignes: [["Compatibilité chipset carte mère", "AMD B650 · AMD B650E · AMD X670 · AMD X670E · AMD X870 · AMD X870E · AMD B840 · AMD B850 · AMD A620"]] }]); });
  const f = page.locator('[data-card="cpu"] details.fiche');
  const b = await f.locator("summary").boundingBox();
  expect(b.height).toBeGreaterThanOrEqual(48);
  await f.locator("summary").click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
