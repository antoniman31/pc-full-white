// Aucune couleur écrite en dur dans site/style.css hors des définitions de jetons (règle commune « Design », 24/11/2026).
// Pourquoi : à l'audit, 6 couleurs étaient écrites dans les règles (un dégradé, des ombres, un voile, le fond du schéma
// de flux d'air) au lieu d'un jeton : le thème ne pouvait pas les corriger et rien ne le voyait. Lancer : node --test tests/unit/couleurs.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../site/style.css", import.meta.url), "utf-8");
const COULEUR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/g;

function couleursEnDur(source) {
  const sansCommentaires = source.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  const trouvees = [];
  sansCommentaires.split("\n").forEach((ligne, i) => {
    // Une définition de jeton (« --am31-blue: #5493FF; ») est l'endroit où une couleur doit vivre.
    const horsJetons = ligne.replace(/--[\w-]+\s*:[^;]*;/g, "");
    for (const m of horsJetons.matchAll(COULEUR)) trouvees.push(`site/style.css:${i + 1} ${m[0]}`);
  });
  return trouvees;
}

test("aucune couleur en dur dans site/style.css hors des définitions de jetons", () => {
  assert.deepEqual(couleursEnDur(css), [], "couleur à passer en jeton --…");
});

test("le détecteur voit une couleur et ignore jetons et commentaires", () => {
  // Le contrôle du contrôle : une expression cassée donnerait du vert partout.
  assert.equal(couleursEnDur(".a { background: #fff; box-shadow: 0 0 2px rgba(0,0,0,.5); }").length, 2);
  assert.deepEqual(couleursEnDur(":root { --x: light-dark(#fff, #000); }"), []);
  assert.deepEqual(couleursEnDur("/* était #8b93a7 */ .a { color: var(--ink); }"), []);
});

// Même règle pour les espacements (21/12/2026) : margin, padding et gap passent par --esp-N. Au-delà de 32 px, ce sont des
// réserves de mise en page propres à un endroit (barres, rail, ancres) : elles restent écrites sur place.
function espacementsEnDur(source) {
  const sansCommentaires = source.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  const trouves = [];
  for (const m of sansCommentaires.matchAll(/(?<![\w-])((?:scroll-)?(?:margin|padding)(?:-[a-z]+)*|(?:row-|column-)?gap)\s*:\s*([^;}]*)/g)) {
    for (const [, n] of m[2].matchAll(/(?<![\w.-])-?(\d+(?:\.\d+)?)px/g)) {
      if (Number(n) > 0 && Number(n) <= 32) trouves.push(`site/style.css:${sansCommentaires.slice(0, m.index).split("\n").length} ${m[0].trim()}`);
    }
  }
  return trouves;
}

test("aucun espacement en dur dans site/style.css", () => {
  assert.deepEqual(espacementsEnDur(css), [], "espacement à passer en jeton --esp-…");
});

test("chaque jeton d'espacement utilisé existe et vaut son nom", () => {
  // Un var() sans définition ne casse rien de visible : la marge tombe à zéro en silence.
  const definis = new Map([...css.matchAll(/--esp-(\d+):\s*(\d+)px/g)].map((m) => [m[1], m[2]]));
  for (const [nom, valeur] of definis) assert.equal(nom, valeur);
  const manquants = [...css.matchAll(/var\(--esp-(\d+)\)/g)].map((m) => m[1]).filter((n) => !definis.has(n));
  assert.deepEqual(manquants, []);
  assert.ok(definis.size > 0);
});

test("le détecteur d'espacements voit une marge et ignore réserves, zéros et autres propriétés", () => {
  assert.equal(espacementsEnDur(".a { margin: 0 12px; gap: 4px }").length, 2);
  assert.equal(espacementsEnDur(".a { margin-top: -4px; }").length, 1);
  assert.deepEqual(espacementsEnDur(".a { padding: 0 0 80px; width: 12px; } /* margin: 3px */"), []);
});
