// Application installable et ouverte sans réseau : manifeste, icônes, sw.js, bandeau « hors ligne », bouton « Installer ».
// Seul fichier de test qui laisse tourner le service worker (voir playwright.config.mjs) : c'est lui qu'on teste ici.
import { test, expect } from "@playwright/test";
import { ouvrirOnglet } from "./nav.mjs";
import AxeBuilder from "@axe-core/playwright";

test.use({ serviceWorkers: "allow" });

// Le service worker s'installe à la première visite et prend la main sans attendre : on recharge une fois pour
// vérifier le cas réel d'une deuxième visite, puis on attend que les prix soient affichés.
async function pret(page) {
  await page.goto("/site/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await expect(page.locator("#progress-cur")).not.toHaveText("—", { timeout: 10_000 });
}

test("le manifeste est lié, valide, et ses trois icônes existent à la bonne taille", async ({ page, request }) => {
  await page.goto("/site/");
  const url = new URL(await page.locator('link[rel="manifest"]').getAttribute("href"), page.url()).href;
  const m = await (await request.get(url)).json();
  expect(m).toMatchObject({ display: "standalone", lang: "fr", start_url: "./", scope: "./", background_color: "#000000" });
  expect(m.name).toBeTruthy();
  expect(m.short_name.length).toBeLessThanOrEqual(12);               // au-delà, Android coupe le nom sous l'icône
  const usages = m.icons.map((i) => `${i.sizes} ${i.purpose}`).sort();
  expect(usages).toEqual(["192x192 any", "512x512 any", "512x512 maskable"]);
  for (const icone of m.icons) {
    const r = await request.get(new URL(icone.src, url).href);
    expect(r.ok(), icone.src).toBe(true);
    const png = await r.body();
    const [l, h] = icone.sizes.split("x").map(Number);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)], icone.src).toEqual([l, h]);   // dimensions lues dans l'en-tête PNG
  }
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "icons/apple-touch-icon.png");
  expect((await request.get(new URL("icons/apple-touch-icon.png", page.url()).href)).ok()).toBe(true);
});

test("chaque fichier que sw.js garde hors ligne existe", async ({ page, request }) => {
  await page.goto("/site/");
  const texte = await (await request.get(new URL("sw.js", page.url()).href)).text();
  const liste = new Function(`return ${/const PRECACHE = (\[[\s\S]*?\]);/.exec(texte)[1]}`)();
  expect(liste.length).toBeGreaterThan(10);
  for (const u of liste) {
    expect((await request.get(new URL(u, page.url()).href)).ok(), u).toBe(true);
  }
});

test("hors ligne, la page et les derniers prix s'ouvrent, avec le bandeau ; en ligne, il disparaît", async ({ page, context }) => {
  await pret(page);
  await expect(page.locator("#hors-ligne")).toBeHidden();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("#progress-cur")).not.toHaveText("—", { timeout: 10_000 });
  await expect(page.locator("#hors-ligne")).toBeVisible();
  await expect(page.locator("#hors-ligne-texte")).toContainText(/^Hors ligne : les prix affichés datent du \d{1,2}(er)? \S+ \d{4}\./);
  await context.setOffline(false);
  await page.reload();
  await expect(page.locator("#progress-cur")).not.toHaveText("—", { timeout: 10_000 });
  await expect(page.locator("#hors-ligne")).toBeHidden();       // le réseau passe avant le cache : plus rien du cache ne reste affiché
});

test("les appels à api.github.com ne passent jamais par le service worker", async ({ page }) => {
  await pret(page);
  let vus = 0;
  // page.route ne voit que les requêtes que le navigateur envoie lui-même : si sw.js les reprenait, il y en aurait zéro
  await page.route("https://api.github.com/**", (route) => {
    vus++;
    route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"ok":true}' });
  });
  const rep = await page.evaluate(async () => (await fetch("https://api.github.com/rate_limit")).json());
  expect(rep).toEqual({ ok: true });
  expect(vus).toBe(1);
});

test("la carte Application dit ce qui est prêt ; le bouton Installer n'apparaît que sur invitation du navigateur", async ({ page }) => {
  await pret(page);
  await ouvrirOnglet(page, "reglages");
  const bouton = page.locator("#pwa-install");
  await expect(page.locator("#pwa-etat")).toContainText(/^Disponible sans réseau : oui, avec les prix du \d{1,2}(er)? \S+ \d{4}\.$/);
  await expect(bouton).toBeHidden();
  await page.evaluate(() => {
    const invite = new Event("beforeinstallprompt", { cancelable: true });
    invite.prompt = () => { window.__invites = (window.__invites || 0) + 1; return Promise.resolve(); };
    invite.userChoice = Promise.resolve({ outcome: "accepted" });
    window.dispatchEvent(invite);
  });
  await expect(bouton).toBeVisible();
  expect((await bouton.boundingBox()).height).toBeGreaterThanOrEqual(48);
  await bouton.click();
  expect(await page.evaluate(() => window.__invites)).toBe(1);
  await expect(bouton).toBeHidden();                              // une invite ne sert qu'une fois
});

for (const theme of ["light", "dark"]) {
  test(`le bandeau hors ligne et la carte Application passent WCAG AA (thème ${theme})`, async ({ page, context }) => {
    await page.emulateMedia({ colorScheme: theme });
    await pret(page);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator("#hors-ligne")).toBeVisible();
    await ouvrirOnglet(page, "reglages");
    await page.evaluate(() => {                                    // fait apparaître le bouton, pour qu'il soit mesuré aussi
      const invite = new Event("beforeinstallprompt", { cancelable: true });
      invite.prompt = () => Promise.resolve();
      invite.userChoice = Promise.resolve({ outcome: "dismissed" });
      window.dispatchEvent(invite);
    });
    await expect(page.locator("#pwa-install")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include("#hors-ligne").include("#pwa-card")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}
