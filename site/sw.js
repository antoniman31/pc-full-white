// Service worker : le site s'ouvre sans réseau, avec les derniers prix lus.
// Règle de fond : le réseau passe toujours avant le cache pour la page et pour les prix ; le cache n'est qu'un secours.
// Un prix périmé affiché à la place d'un prix frais serait pire que pas de page.
//
// Le bloc entre les deux repères est écrit par scripts/stamp_assets.py (liste des fichiers et empreinte) : ne pas le
// modifier à la main, la CI le vérifie.

// >>> généré par scripts/stamp_assets.py
const VERSION = "02bfc673ef";
const PRECACHE = [
  "./",
  "style.css?v=f64eb47020",
  "app.js?v=2aeb00883c",
  "manifest.webmanifest",
  "favicon.svg",
  "airflow-antec-c8.webp",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "fonts/inter-latin-wght-normal.woff2",
  "fonts/jetbrains-mono-latin-wght-normal.woff2",
  "fonts/space-grotesk-latin-wght-normal.woff2",
  "logo/am31-masque-contour.png",
  "logo/am31-masque-reflets.png",
  "logo/am31-masque-remplissage.png",
];
// <<< fin généré

const CACHE = `pcfw-${VERSION}`;
const DONNEES = "pcfw-donnees";                       // jamais vidé par une mise à jour : c'est ce qui reste quand on est hors ligne
const PRIX = new URL("../data/prices.json", self.location).href;
const PATIENCE_MS = 3000;                             // au-delà, on sert le cache et le réseau finit en arrière-plan

self.addEventListener("install", (event) => {
  // Un fichier injoignable à l'installation ne doit pas empêcher le reste : le réseau d'abord rattrape le manque.
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // `reload` : on veut la version du serveur, pas celle que le navigateur garde déjà dix minutes
    await Promise.allSettled(PRECACHE.map((url) => cache.add(new Request(url, { cache: "reload" }))));
    try { await (await caches.open(DONNEES)).add(new Request(PRIX, { cache: "reload" })); } catch { /* hors ligne : les prix viendront à la première visite en ligne */ }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const nom of await caches.keys()) {
      if (nom.startsWith("pcfw-") && nom !== CACHE && nom !== DONNEES) await caches.delete(nom);
    }
    await self.clients.claim();
  })());
});

// Réponse servie depuis le cache : l'en-tête permet à la page de dire « hors ligne » au lieu de faire croire à des prix du jour.
function marquee(reponse) {
  const entetes = new Headers(reponse.headers);
  entetes.set("x-pcfw-cache", "1");
  return new Response(reponse.body, { status: reponse.status, statusText: reponse.statusText, headers: entetes });
}

function reseauDabord(event, nomCache, ignoreSearch) {
  const requete = event.request;
  const reseau = fetch(requete).then(async (reponse) => {
    if (reponse.ok) await (await caches.open(nomCache)).put(requete, reponse.clone());
    return reponse;
  });
  event.waitUntil(reseau.catch(() => {}));            // la mise à jour du cache se termine même si on a déjà répondu
  const delai = new Promise((fin) => setTimeout(() => fin(null), PATIENCE_MS));
  return Promise.race([reseau.catch(() => null), delai]).then(async (reponse) => {
    if (reponse) return reponse;
    const copie = await caches.match(requete, { ignoreSearch });
    return copie ? marquee(copie) : reseau;           // sans cache, on attend le réseau, ou son échec
  });
}

async function cacheDabord(requete) {
  const copie = await caches.match(requete);
  if (copie) return copie;
  try {
    return await fetch(requete);
  } catch {
    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const requete = event.request;
  if (requete.method !== "GET") return;
  const url = new URL(requete.url);
  // Rien d'autre que le site lui-même : l'API GitHub (envoi des changements, relevé) ne passe jamais par ici.
  if (url.origin !== self.location.origin) return;
  if (requete.mode === "navigate") {
    event.respondWith(reseauDabord(event, CACHE, true));
  } else if (url.href === PRIX) {
    event.respondWith(reseauDabord(event, DONNEES, false));
  } else if (PRECACHE.some((p) => new URL(p, self.location).href === url.href)) {
    event.respondWith(cacheDabord(requete));          // fichiers numérotés par leur empreinte : le cache est reconstruit à chaque version
  }
  // le reste (version.json, etc.) passe sans toucher au réseau ni au cache
});
