// Dessine les icônes de l'application installée (site/icons/*.png) : le ventilo ARGB à anneau au spectre RGB complet,
// choisi par Antoni le 22/12/2026. Les PNG sont commités : ce script ne sert qu'à les refaire si le dessin change.
//
//   node scripts/icones_pwa.mjs
//
// Un navigateur est nécessaire ; en cloud, le Chromium de Playwright peut manquer :
//   CHROMIUM=/opt/pw-browsers/chromium node scripts/icones_pwa.mjs
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SORTIE = join(dirname(fileURLToPath(import.meta.url)), "..", "site", "icons");
mkdirSync(SORTIE, { recursive: true });

const SPECTRE = "conic-gradient(from 0deg,#ff4d6d,#ffb84d,#fff04d,#4dff88,#3fd0ff,#5493FF,#c04dff,#ff4d6d)";
const PALES = Array.from({ length: 8 }, (_, i) =>
  `<path d="M50 50 C 58 36, 74 30, 80 38 C 72 44, 62 48, 50 50Z" fill="#e6edf9" transform="rotate(${i * 45} 50 50)"/>`).join("");

// `echelle` : réduit le dessin pour rester dans la zone sûre d'une icône « maskable » (cercle de 80 % du côté, que
// l'anneau, à 80 % du côté, ne ferait que toucher) ; `coins` : arrondi du carré, pour l'icône « any » (transparent autour).
const page = (taille, { echelle = 1, coins = 0 }) => `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;background:transparent}
  .ic{position:relative;width:${taille}px;height:${taille}px;background:#000;border-radius:${coins}%;overflow:hidden}
  .dessin{position:absolute;inset:0;transform:scale(${echelle})}
  .anneau{position:absolute;inset:10%;border-radius:50%;background:${SPECTRE};
    -webkit-mask:radial-gradient(circle closest-side,transparent 91%,#000 91.6%);mask:radial-gradient(circle closest-side,transparent 91%,#000 91.6%)}
  svg{position:absolute;inset:0;width:100%;height:100%}
</style><div class="ic"><div class="dessin"><div class="anneau"></div>
<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="31" fill="#0a1528"/>${PALES}<circle cx="50" cy="50" r="8" fill="#2464c0" stroke="#8db8ff" stroke-width="2"/></svg></div></div>`;

const FICHIERS = [
  ["icon-192.png", 192, { coins: 22 }],
  ["icon-512.png", 512, { coins: 22 }],
  ["icon-maskable-512.png", 512, { echelle: 0.9 }],      // plein cadre : le système découpe lui-même la forme
  ["apple-touch-icon.png", 180, { echelle: 0.9 }],        // iOS arrondit lui-même et refuse la transparence
];

const navigateur = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [nom, taille, options] of FICHIERS) {
  const p = await navigateur.newPage({ viewport: { width: taille, height: taille }, deviceScaleFactor: 1 });
  await p.setContent(page(taille, options));
  await p.screenshot({ path: join(SORTIE, nom), omitBackground: true });
  await p.close();
  console.log("écrit", nom);
}
await navigateur.close();
