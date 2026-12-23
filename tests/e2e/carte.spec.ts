import { readFileSync } from "node:fs";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { COMPTES_CARTE, seConnecter } from "./comptes";

// Carte en grand (US-08) : un ami par navigateur (comptes.ts) qui a tiré les cartes 1 et 3 de la première
// collection, écrites directement sur la base locale.
type Manifeste = {
  collections: {
    nom: string;
    cartes: {
      id: string;
      numero: number;
      titre: string;
      carte: { petite: string; grande: string };
    }[];
  }[];
};
const { collections }: Manifeste = JSON.parse(
  readFileSync("src/lib/collections/manifeste.json", "utf8"),
);
const collection = collections[0]!;
const [premiere, deuxieme, troisieme] = collection.cartes;
const total = collection.cartes.length;

test.use({ storageState: { cookies: [], origins: [] } });
test.skip(total < 3, "Il faut une collection d'au moins trois cartes.");
test.describe.configure({ mode: "serial" });

let contexte: BrowserContext;
let page: Page;

test.beforeAll(async ({ browser }, testInfo) => {
  const compte =
    COMPTES_CARTE[testInfo.project.name as keyof typeof COMPTES_CARTE];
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
  const { error } = await admin.from("tirages").insert([
    {
      user_id,
      carte_id: premiere!.id,
      jour: "2026-12-15",
      tire_le: "2026-12-15T09:00:00Z",
    },
    {
      user_id,
      carte_id: troisieme!.id,
      jour: "2026-12-17",
      tire_le: "2026-12-17T09:00:00Z",
    },
  ]);
  if (error) throw error;
  contexte = await browser.newContext();
  page = await contexte.newPage();
  await page.goto("/connexion");
  await seConnecter(page, compte);
  await expect(page).toHaveURL("/");
});

test.afterAll(() => contexte.close());

test("toucher une carte de la grille l'ouvre en grand", async () => {
  await page.goto("/cartes");
  await page.getByRole("link", { name: troisieme!.titre, exact: true }).click();
  await expect(page).toHaveURL(`/cartes/${troisieme!.id}`);
  await expect(
    page.getByRole("heading", { name: troisieme!.titre, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      `${collection.nom} · N° ${troisieme!.numero} / ${total} · tirée le 17 décembre`,
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "‹ Mes cartes", exact: true }),
  ).toHaveAttribute("href", "/cartes");
});

test("glisser mène à la carte voisine de la collection, sans revenir à la grille", async () => {
  // Glisser vers la droite = défilement du rail vers la carte précédente ; la 2 n'est pas à moi : c'est la 1.
  await page
    .getByLabel(`Mes cartes ${collection.nom}`)
    .evaluate((el) => el.scrollTo({ left: 0 }));
  await expect(
    page.getByRole("heading", { name: premiere!.titre, exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(`/cartes/${premiere!.id}`);
  await expect(page.getByText(/· tirée le 15 décembre$/)).toBeVisible();
});

test("la carte en grand depuis « Par date »", async () => {
  await page.goto("/cartes?vue=date");
  await page.getByRole("link", { name: new RegExp(premiere!.titre) }).click();
  await expect(page).toHaveURL(`/cartes/${premiere!.id}`);
});

test("une carte qui n'est pas à moi : page introuvable, sans rien d'elle", async () => {
  const reponse = await page.goto(`/cartes/${deuxieme!.id}`);
  expect(reponse?.status()).toBe(404);
  const html = await page.content();
  expect(html).not.toContain(deuxieme!.carte.petite);
  expect(html).not.toContain(deuxieme!.carte.grande);
  expect(html).not.toContain(deuxieme!.titre);
  const inconnue = await page.goto("/cartes/inconnue");
  expect(inconnue?.status()).toBe(404);
});
