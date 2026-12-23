import { readFileSync } from "node:fs";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { COMPTES_ILLIMITE, seConnecter } from "./comptes";

// Propriétaire sans limite par jour (SPEC v1.2) : un compte propriétaire par navigateur (comptes.ts), tirages effacés
// avant le test, directement sur la base locale.
type Manifeste = {
  collections: {
    slug: string;
    nom: string;
    cartes: { titre: string }[];
  }[];
};
const { collections }: Manifeste = JSON.parse(
  readFileSync("src/lib/collections/manifeste.json", "utf8"),
);
const collection = collections[0]!;

test.use({ storageState: { cookies: [], origins: [] } });
test.skip(
  collections.length === 0 || collection.cartes.length < 2,
  "Il faut une collection d'au moins deux cartes.",
);

let contexte: BrowserContext;
let page: Page;

test.beforeAll(async ({ browser }, testInfo) => {
  const compte =
    COMPTES_ILLIMITE[testInfo.project.name as keyof typeof COMPTES_ILLIMITE];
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
  const { error } = await admin
    .from("tirages")
    .delete()
    .eq("user_id", data!.user_id);
  if (error) throw error;
  contexte = await browser.newContext();
  page = await contexte.newPage();
  await page.goto("/connexion");
  await seConnecter(page, compte);
  await expect(page).toHaveURL("/");
});

test.afterAll(() => contexte.close());

const tirer = async () => {
  await page.goto("/");
  await page
    .getByRole("link", { name: new RegExp(`^Tirer dans ${collection.nom},`) })
    .click();
  await page.getByRole("button", { name: "Tirer", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Nouvelle carte !" }),
  ).toBeVisible({ timeout: 10_000 });
  return page
    .locator(".retournement-recto img.carte-illustration")
    .getAttribute("alt");
};

test("deux tirages le même jour, deux cartes différentes ; l'accueil propose toujours de tirer", async () => {
  const total = collection.cartes.length;
  await expect(
    page.getByText("Propriétaire : tirages sans limite."),
  ).toBeVisible();

  const premiere = await tirer();
  await page.getByRole("link", { name: "‹ Accueil", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Ta carte du jour t'attend" }),
  ).toBeVisible();
  await expect(page.getByText("Carte du jour", { exact: true })).toHaveCount(0);
  await expect(
    page.getByRole("link", {
      name: `Tirer dans ${collection.nom}, 1 sur ${total}`,
    }),
  ).toBeVisible();

  const seconde = await tirer();
  expect(seconde).not.toBe(premiere);
  await expect(
    page.getByText(`${collection.nom} · 2 / ${total}`),
  ).toBeVisible();
});
