import { readFileSync } from "node:fs";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { COMPTES_HISTORIQUE, seConnecter } from "./comptes";

// Mes cartes (US-07) : un ami par navigateur (comptes.ts) qui a tiré les cartes 1 et 3 de la première collection,
// écrites directement sur la base locale.
type Manifeste = {
  collections: {
    slug: string;
    nom: string;
    cartes: {
      id: string;
      numero: number;
      titre: string;
      carte: { petite: string; grande: string };
      fond: string;
    }[];
  }[];
};
const { collections }: Manifeste = JSON.parse(
  readFileSync("src/lib/collections/manifeste.json", "utf8"),
);
const collection = collections[0]!;
const [premiere, deuxieme, troisieme] = collection.cartes;

test.use({ storageState: { cookies: [], origins: [] } });
test.skip(
  collection.cartes.length < 3,
  "Il faut une collection d'au moins trois cartes.",
);
test.describe.configure({ mode: "serial" });

let contexte: BrowserContext;
let page: Page;

test.beforeAll(async ({ browser }, testInfo) => {
  const compte =
    COMPTES_HISTORIQUE[
      testInfo.project.name as keyof typeof COMPTES_HISTORIQUE
    ];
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

test("par collection : progression, cartes obtenues, manquantes en dos numéroté", async () => {
  await page
    .getByRole("navigation", { name: "Navigation" })
    .getByRole("link", { name: "Mes cartes", exact: true })
    .click();
  await expect(page).toHaveURL("/cartes");
  await expect(
    page.getByRole("heading", { name: "Mes cartes", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Mes cartes", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("link", { name: "Par collection", exact: true }),
  ).toHaveAttribute("aria-current", "page");

  const section = page.getByRole("region", { name: collection.nom });
  await expect(
    section.getByRole("img", { name: collection.nom }),
  ).toBeVisible();
  await expect(
    section.getByText(`2 / ${collection.cartes.length}`, { exact: true }),
  ).toBeVisible();
  const cases = section.getByRole("listitem");
  await expect(cases).toHaveCount(collection.cartes.length);
  await expect(
    cases.nth(0).getByRole("link", { name: premiere!.titre, exact: true }),
  ).toHaveAttribute("href", `/cartes/${premiere!.id}`);
  await expect(cases.nth(1)).toHaveAccessibleName(
    `N° ${deuxieme!.numero}, pas encore tirée`,
  );
  await expect(cases.nth(1).getByText(`N° ${deuxieme!.numero}`)).toBeVisible();
  // Une carte manquante ne s'ouvre pas.
  await expect(cases.nth(1).getByRole("link")).toHaveCount(0);
  await expect(
    cases.nth(2).getByRole("link", { name: troisieme!.titre, exact: true }),
  ).toHaveAttribute("href", `/cartes/${troisieme!.id}`);

  // Une carte manquante ne laisse rien passer d'elle : ni titre ni image (ADR-02).
  const html = await page.content();
  for (const manquante of collection.cartes.slice(3).concat(deuxieme!)) {
    expect(html).not.toContain(manquante.carte.petite);
    expect(html).not.toContain(manquante.carte.grande);
    expect(html).not.toContain(manquante.titre);
  }

  const largeur = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
  expect(largeur).toBeLessThanOrEqual(390);
});

test("par date : de la plus récente à la plus ancienne, avec la date", async () => {
  await page.getByRole("link", { name: "Par date", exact: true }).click();
  await expect(page).toHaveURL("/cartes?vue=date");
  const lignes = page
    .getByRole("list", { name: "Mes cartes par date" })
    .getByRole("listitem");
  await expect(lignes).toHaveCount(2);
  await expect(lignes.nth(0)).toContainText(troisieme!.titre);
  await expect(lignes.nth(0)).toContainText("Tirée le 17 décembre");
  await expect(lignes.nth(1)).toContainText(premiere!.titre);
  await expect(lignes.nth(1)).toContainText("Tirée le 15 décembre");
});

test("la barre d'onglets ramène à l'accueil", async () => {
  await page
    .getByRole("navigation", { name: "Navigation" })
    .getByRole("link", { name: "Tirer", exact: true })
    .click();
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("link", { name: "Tirer", exact: true }),
  ).toHaveAttribute("aria-current", "page");
});
