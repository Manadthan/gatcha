import { readFileSync } from "node:fs";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { jourDeParis } from "../../src/lib/tirage/jour";
import { COMPTES_TIRAGE, seConnecter } from "./comptes";

// Tirage (US-05, US-06) avec un compte propre à chaque navigateur (comptes.ts) ; ses tirages sont effacés avant
// chaque test, directement sur la base locale.
type Manifeste = {
  collections: {
    slug: string;
    nom: string;
    cartes: { id: string; titre: string }[];
  }[];
};
const { collections }: Manifeste = JSON.parse(
  readFileSync("src/lib/collections/manifeste.json", "utf8"),
);

const admin = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.E2E_SUPABASE_SECRET_KEY ?? "",
    { auth: { persistSession: false, autoRefreshToken: false } },
  ).schema("gatcha");

test.describe.configure({ mode: "serial" });
test.use({ storageState: { cookies: [], origins: [] } });
test.skip(collections.length === 0, "Aucune collection dans le dépôt.");

let contexte: BrowserContext;
let page: Page;
let userId: string;
const collection = collections[0]!;
const titres = collection.cartes.map((c) => c.titre);

test.beforeAll(async ({ browser }, testInfo) => {
  const compte =
    COMPTES_TIRAGE[testInfo.project.name as keyof typeof COMPTES_TIRAGE];
  const { data } = await admin()
    .from("membres")
    .select("user_id")
    .eq("pseudo", compte.pseudo)
    .single();
  userId = data!.user_id;
  // Une seule connexion par navigateur : Supabase limite les connexions par minute.
  contexte = await browser.newContext();
  page = await contexte.newPage();
  await page.goto("/connexion");
  await seConnecter(page, compte);
  await expect(page).toHaveURL("/");
});

test.afterAll(() => contexte.close());

test.beforeEach(async () => {
  const { error } = await admin()
    .from("tirages")
    .delete()
    .eq("user_id", userId);
  if (error) throw error;
});

const carteRevelee = () =>
  page
    .locator(".retournement-recto img.carte-illustration")
    .getAttribute("alt");

test("tirer : le dos, « Tirer », le retournement, la carte révélée, son fond d'écran, puis l'accueil", async () => {
  await page.goto("/");
  await page
    .getByRole("link", {
      name: `Tirer dans ${collection.nom}, 0 sur ${collection.cartes.length}`,
    })
    .click();
  await expect(page).toHaveURL(`/tirer/${collection.slug}`);
  await expect(
    page.getByRole("heading", { name: "Ta carte t'attend" }),
  ).toBeVisible();
  // Seul le dos est envoyé avant le tirage (ADR-02) : aucune image de carte dans la page.
  expect(await page.content()).not.toMatch(/\/c\/[^"]+\.webp/);

  await page.getByRole("button", { name: "Tirer", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "La carte se retourne…" }),
  ).toBeVisible();
  await expect(
    page.getByText("Elle est déjà à toi, même si tu fermes la page."),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Nouvelle carte !" }),
  ).toBeVisible({ timeout: 10_000 });
  const titre = await carteRevelee();
  expect(titres).toContain(titre);
  await expect(
    page.getByText(`${collection.nom} · 1 / ${collection.cartes.length}`),
  ).toBeVisible();

  // Carte révélée (maquette 03) : « Mon historique » et « Voir en fond d'écran », qui ouvre le fond de cette carte.
  await expect(
    page.getByRole("link", { name: "Mon historique", exact: true }),
  ).toHaveAttribute("href", "/cartes");
  const id = collection.cartes.find((c) => c.titre === titre)!.id;
  await page
    .getByRole("link", { name: "Voir en fond d'écran", exact: true })
    .click();
  await expect(page).toHaveURL(`/cartes/${id}/fond`);
  await expect(
    page.getByRole("img", { name: titre!, exact: true }),
  ).toBeVisible();

  await page.goto("/");
  await expect(page.getByText("Carte du jour", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: titre!, exact: true }),
  ).toBeVisible();

  // Déjà tirée aujourd'hui : la page de tirage renvoie à l'accueil.
  await page.goto(`/tirer/${collection.slug}`);
  await expect(page).toHaveURL("/");
});

test("« Réduire les animations » : la carte s'affiche sans retournement", async () => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/tirer/${collection.slug}`);
  await expect(page.locator(".retournement-int")).toHaveCSS(
    "transition-duration",
    "0s",
  );
  await page.getByRole("button", { name: "Tirer", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Nouvelle carte !" }),
  ).toBeVisible();
  expect(titres).toContain(await carteRevelee());
  await page.emulateMedia({ reducedMotion: null });
});

test("deux onglets en même temps : une seule carte", async () => {
  const autre = await contexte.newPage();
  await Promise.all(
    [page, autre].map((p) => p.goto(`/tirer/${collection.slug}`)),
  );
  await Promise.all(
    [page, autre].map((p) =>
      p.getByRole("button", { name: "Tirer", exact: true }).click(),
    ),
  );
  const resultats = await Promise.all(
    [page, autre].map(async (p) => {
      const titre = p.getByRole("heading", {
        name: /^(Nouvelle carte !|Ta carte du jour)$/,
      });
      await expect(titre).toBeVisible({ timeout: 10_000 });
      return {
        titre: await titre.textContent(),
        carte: await p
          .locator(".retournement-recto img.carte-illustration")
          .getAttribute("alt"),
      };
    }),
  );
  await autre.close();
  expect(resultats.map((r) => r.titre).sort()).toEqual([
    "Nouvelle carte !",
    "Ta carte du jour",
  ]);
  expect(resultats[0]!.carte).toBe(resultats[1]!.carte);
  const { count } = await admin()
    .from("tirages")
    .select("carte_id", { count: "exact", head: true })
    .eq("user_id", userId);
  expect(count).toBe(1);
});

test("toutes les cartes obtenues : plus de tirage, « Tu as toutes les cartes ! »", async () => {
  // Une carte par jour passé (unique par jour), aucune aujourd'hui.
  const cartes = collections.flatMap((c) => c.cartes);
  const { error } = await admin()
    .from("tirages")
    .insert(
      cartes.map((carte, i) => ({
        user_id: userId,
        carte_id: carte.id,
        jour: jourDeParis(new Date(Date.now() - (i + 1) * 86_400_000)),
      })),
    );
  if (error) throw error;
  await page.goto(`/tirer/${collection.slug}`);
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { name: "Tu as toutes les cartes !" }),
  ).toBeVisible();
  await expect(page.getByText("Complète", { exact: true })).toHaveCount(
    collections.length,
  );
  await expect(
    page.getByRole("list", { name: "Collections" }).getByRole("link"),
  ).toHaveCount(0);
});
