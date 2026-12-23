import { readFileSync } from "node:fs";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { COMPTES_FOND, seConnecter } from "./comptes";

// Fond d'écran (US-09) : un ami par navigateur (comptes.ts) qui a tiré la carte 1 de la première collection. La CI
// n'a pas d'iPhone : le partage natif est simulé (le vrai essai a été fait sur l'iPhone le 18/12, ADR-06).
type Manifeste = {
  collections: {
    cartes: { id: string; titre: string; fond: string }[];
  }[];
};
const { collections }: Manifeste = JSON.parse(
  readFileSync("src/lib/collections/manifeste.json", "utf8"),
);
const [premiere, deuxieme] = collections[0]!.cartes;
const adresse = `/cartes/${premiere!.id}/fond`;

type Partage = { name: string; type: string; size: number };
type Reponse = "ok" | "AbortError" | "NotAllowedError" | "absent";

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ mode: "serial" });

let contexte: BrowserContext;

test.beforeAll(async ({ browser }, testInfo) => {
  const compte =
    COMPTES_FOND[testInfo.project.name as keyof typeof COMPTES_FOND];
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.E2E_SUPABASE_SECRET_KEY ?? "",
    { auth: { persistSession: false, autoRefreshToken: false } },
  ).schema("gatcha");
  const { data } = await admin
    .from("membres")
    .select("user_id")
    .eq("pseudo", compte.pseudo)
    .single();
  const user_id = data!.user_id;
  const efface = await admin.from("tirages").delete().eq("user_id", user_id);
  if (efface.error) throw efface.error;
  const { error } = await admin.from("tirages").insert({
    user_id,
    carte_id: premiere!.id,
    jour: "2026-12-15",
    tire_le: "2026-12-15T09:00:00Z",
  });
  if (error) throw error;
  contexte = await browser.newContext();
  const page = await contexte.newPage();
  await page.goto("/connexion");
  await seConnecter(page, compte);
  await expect(page).toHaveURL("/");
  await page.close();
});

test.afterAll(() => contexte.close());

/** Nouvel onglet (session gardée) où le partage natif répond comme demandé. */
async function onglet(reponse: Reponse): Promise<Page> {
  const page = await contexte.newPage();
  await page.addInitScript((reponse: Reponse) => {
    const partages: Partage[] = [];
    Object.assign(window, { __partages: partages });
    if (reponse === "absent") {
      Object.defineProperty(navigator, "share", { value: undefined });
      Object.defineProperty(navigator, "canShare", { value: undefined });
      return;
    }
    Object.defineProperty(navigator, "canShare", {
      value: (donnees?: ShareData) => (donnees?.files?.length ?? 0) > 0,
    });
    Object.defineProperty(navigator, "share", {
      value: async (donnees: ShareData) => {
        for (const f of donnees.files ?? []) {
          partages.push({ name: f.name, type: f.type, size: f.size });
        }
        if (reponse !== "ok") throw new DOMException("simulé", reponse);
      },
    });
  }, reponse);
  return page;
}

const partages = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { __partages: Partage[] }).__partages,
  );
const enregistrer = (page: Page) =>
  page.getByRole("button", { name: "Enregistrer", exact: true });
const aide = (page: Page) => page.getByRole("dialog");

test("depuis la carte en grand : l'illustration seule, en plein écran, au format iPhone", async () => {
  const page = await onglet("ok");
  await page.goto(`/cartes/${premiere!.id}`);
  await page.getByRole("link", { name: "Fond d'écran", exact: true }).click();
  await expect(page).toHaveURL(adresse);

  const image = page.getByRole("img", { name: premiere!.titre, exact: true });
  await expect(image).toHaveAttribute("src", premiere!.fond);
  const taille = await image.evaluate(async (el: HTMLImageElement) => {
    await el.decode();
    return [el.naturalWidth, el.naturalHeight];
  });
  expect(taille[0]).toBeGreaterThanOrEqual(1179);
  expect(taille[1]).toBeGreaterThanOrEqual(2556);
  // Sans cadre ni logo : aucune carte dessinée sur la page.
  await expect(page.locator(".carte")).toHaveCount(0);

  // Toucher l'image masque les boutons ; la toucher encore les montre.
  await expect(enregistrer(page)).toBeEnabled();
  await image.click();
  await expect(enregistrer(page)).toBeHidden();
  await image.click();
  await expect(enregistrer(page)).toBeVisible();

  await page.getByRole("link", { name: "✕ Fermer", exact: true }).click();
  await expect(page).toHaveURL(`/cartes/${premiere!.id}`);
  await page.close();
});

test("« Enregistrer » partage le fichier ; l'aide la première fois seulement, puis par « ? »", async () => {
  const page = await onglet("ok");
  await page.goto(adresse);
  await enregistrer(page).click();
  const vus = await partages(page);
  expect(vus).toHaveLength(1);
  expect(vus[0]).toMatchObject({
    name: `gatcha-${premiere!.id}.jpg`,
    type: "image/jpeg",
  });
  expect(vus[0]!.size).toBeGreaterThan(100_000);
  await expect(aide(page)).toContainText("Image enregistrée dans Photos");
  await expect(aide(page)).toContainText("Utiliser comme fond d'écran");
  await page.getByRole("button", { name: "Compris", exact: true }).click();
  await expect(aide(page)).toBeHidden();

  // Seconde fois, même après rechargement : plus d'aide.
  await page.reload();
  await enregistrer(page).click();
  await expect.poll(async () => (await partages(page)).length).toBe(1);
  await expect(
    page.getByRole("status").filter({ hasText: "C'est fait" }),
  ).toBeVisible();
  await expect(aide(page)).toHaveCount(0);

  await page
    .getByRole("button", { name: "Aide : mettre en fond d'écran", exact: true })
    .click();
  await expect(aide(page)).toContainText("Choisis Utiliser comme fond d'écran");
  await page.close();
});

test("feuille de partage fermée : ni message ni aide ; partage refusé : l'appui long proposé", async () => {
  const fermee = await onglet("AbortError");
  await fermee.goto(adresse);
  await enregistrer(fermee).click();
  await expect.poll(async () => (await partages(fermee)).length).toBe(1);
  await expect(
    fermee.getByRole("status").filter({ hasText: "échoué" }),
  ).toHaveCount(0);
  await expect(aide(fermee)).toHaveCount(0);
  await fermee.close();

  const refuse = await onglet("NotAllowedError");
  await refuse.goto(adresse);
  await enregistrer(refuse).click();
  await expect(
    refuse
      .getByRole("status")
      .filter({ hasText: "Le partage a échoué (NotAllowedError)" }),
  ).toBeVisible();
  await refuse.close();
});

test("sans partage (ordinateur) : l'image se télécharge avec son nom", async () => {
  const page = await onglet("absent");
  await page.goto(adresse);
  await expect(enregistrer(page)).toBeEnabled();
  const telechargement = page.waitForEvent("download");
  await enregistrer(page).click();
  expect((await telechargement).suggestedFilename()).toBe(
    `gatcha-${premiere!.id}.jpg`,
  );
  await expect(
    page.getByRole("status").filter({ hasText: "Image téléchargée." }),
  ).toBeVisible();
  await page.close();
});

test("le fond d'écran d'une carte qui n'est pas à moi : page introuvable", async () => {
  const page = await onglet("ok");
  const reponse = await page.goto(`/cartes/${deuxieme!.id}/fond`);
  expect(reponse?.status()).toBe(404);
  expect(await page.content()).not.toContain(deuxieme!.fond);
  await page.close();
});
