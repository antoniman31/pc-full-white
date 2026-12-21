// Bord à bord : rien d'utile sous la caméra ni sous la barre de gestes (audit du 21/12/2026).
// Les encoches sont simulées par Chromium ; le vrai rendu reste à regarder sur le téléphone.
import { test, expect } from "@playwright/test";
import { ouvrirOnglet } from "./nav.mjs";
import { readFileSync } from "node:fs";

const BASE = JSON.parse(readFileSync(new URL("../scraper/tests/fixtures/prices_baseline.json", import.meta.url), "utf-8"));
const CAS = [
  { nom: "portrait", largeur: 412, hauteur: 915, zones: { top: 32, right: 0, bottom: 30, left: 0 } },
  { nom: "paysage, caméra à gauche", largeur: 915, hauteur: 412, zones: { top: 0, right: 48, bottom: 24, left: 48 } },
];

for (const { nom, largeur, hauteur, zones } of CAS) {
  test(`${nom} : barres, boutons et fin de page hors des zones recouvertes`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: zones });
    await page.route("**/data/prices.json", (route) => route.fulfill({ json: structuredClone(BASE) }));
    await page.goto("/site/");
    await expect(page.locator("#progress-cur")).not.toHaveText("—", { timeout: 10_000 });
    const lues = await page.evaluate(() => {
      const s = document.createElement("i");
      s.style.setProperty("padding", "env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)");
      document.body.append(s);
      const c = getComputedStyle(s), r = [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(parseFloat);
      s.remove();
      return r;
    });
    expect(lues, "les encoches simulées arrivent bien à la page").toEqual([zones.top, zones.right, zones.bottom, zones.left]);
    const dehors = [];
    for (const onglet of ["budget", "pc", "achats", "historique", "reglages"]) {
      await ouvrirOnglet(page, onglet);
      for (const bas of [false, true]) {
        dehors.push(...await page.evaluate(({ z, onglet, bas }) => {
          window.scrollTo(0, bas ? document.documentElement.scrollHeight : 0);
          const L = window.innerWidth, H = window.innerHeight, barre = document.querySelector(".destinations").getBoundingClientRect();
          const mauvais = [];
          for (const e of document.querySelectorAll("button, a[href], input, select, summary, h1, h2, h3, p")) {
            if (!e.checkVisibility() || e.closest(".table-scroll, .skip-link")) continue;
            const b = e.getBoundingClientRect();
            if (!b.width || b.bottom < 0 || b.top > H) continue;
            if (b.left < z.left - 0.5 || b.right > L - z.right + 0.5) mauvais.push(`${onglet} côté : ${e.className || e.tagName} [${Math.round(b.left)}-${Math.round(b.right)}]`);
            const fixe = e.closest(".destinations, .topnav");
            if (fixe && (b.top < z.top - 0.5 || b.bottom > H - z.bottom + 0.5)) mauvais.push(`${onglet} barre : ${e.className || e.tagName} [${Math.round(b.top)}-${Math.round(b.bottom)}]`);
          }
          if (bas) {   // tout en bas, la dernière ligne n'est cachée ni par la barre ni par le geste
            const fin = Math.max(...[...document.querySelectorAll(".shell *")].filter(e => e.checkVisibility() && !e.children.length && e.textContent.trim()).map(e => e.getBoundingClientRect().bottom));
            const limite = barre.width > barre.height ? barre.top : H - z.bottom;
            if (fin > limite + 0.5) mauvais.push(`${onglet} fin de page à ${Math.round(fin)}, limite ${Math.round(limite)}`);
          }
          return mauvais;
        }, { z: zones, onglet, bas }));
      }
    }
    expect(dehors, dehors.slice(0, 12).join("\n")).toEqual([]);
  });
}
