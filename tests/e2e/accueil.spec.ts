import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { jourDeParis } from "../../src/lib/tirage/jour";
import { AMI_TEST, PROPRIETAIRE_TEST, seConnecter } from "./comptes";

// Collections lues dans le manifeste (publiées sur la base locale par global-setup.ts, tirages effacés).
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

// Connecté en propriétaire (connexion.setup.ts), sans tirage.
test.describe("Accueil (US-04), avant le tirage du jour", () => {
  test("la carte du jour attend : chaque collection mène au tirage, « Nouveau », sans défilement de côté", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.locator("header").getByText("GATCHA", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByLabel(`Compte de ${PROPRIETAIRE_TEST.pseudo}`),
    ).toHaveText("P");
    if (collections.length === 0) {
      await expect(
        page.getByRole("heading", {
          name: "Les premières cartes arrivent bientôt.",
        }),
      ).toBeVisible();
    } else {
      await expect(
        page.getByRole("heading", {
          name: "Ta carte du jour t'attend",
          exact: true,
        }),
      ).toBeVisible();
      const liste = page.getByRole("list", { name: "Collections" });
      for (const c of collections) {
        const lien = liste.getByRole("link", {
          name: `Tirer dans ${c.nom}, 0 sur ${c.cartes.length}`,
          exact: true,
        });
        await expect(lien).toHaveAttribute("href", `/tirer/${c.slug}`);
        await expect(lien.getByText("Nouveau", { exact: true })).toBeVisible();
      }
    }
    await expect(
      page.getByText("Projet de fan, non affilié aux ayants droit des œuvres."),
    ).toBeVisible();
    const largeur = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(largeur).toBeLessThanOrEqual(390);
  });

  test("n'est pas référencée : noindex et robots.txt fermé", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
    const reponse = await request.get("/robots.txt");
    expect(reponse.ok()).toBe(true);
    expect(await reponse.text()).toContain("Disallow: /");
  });

  // US-11 préparée : le fond suit le réglage de l'iPhone (couleurs de docs/MAQUETTES.md, choix 2).
  for (const [theme, fond] of [
    ["dark", "rgb(14, 17, 22)"],
    ["light", "rgb(245, 243, 238)"],
  ] as const) {
    test(`fond ${theme === "dark" ? "nuit en thème sombre" : "crème en thème clair"}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto("/");
      await expect(page.locator("body")).toHaveCSS("background-color", fond);
    });
  }
});

test.describe("Accueil (US-04), après le tirage du jour", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test.skip(collections.length === 0, "Aucune collection dans le dépôt.");

  test("la carte du jour, le temps avant minuit, plus de lien de tirage", async ({
    page,
  }) => {
    // Tirage de l'ami écrit directement sur la base locale (la page de tirage arrive avec la PR 4). Le même tirage
    // peut venir de l'autre navigateur (Chromium et WebKit en CI) : déjà là, il est gardé.
    const admin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
      process.env.E2E_SUPABASE_SECRET_KEY ?? "",
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { data: comptes, error } = await admin.auth.admin.listUsers();
    if (error) throw error;
    const ami = comptes.users.find((u) => u.email === AMI_TEST.email)!;
    const collection = collections[0]!;
    const carte = collection.cartes[0]!;
    const { error: e } = await admin
      .schema("gatcha")
      .from("tirages")
      .upsert(
        { user_id: ami.id, carte_id: carte.id, jour: jourDeParis(new Date()) },
        { onConflict: "user_id,carte_id", ignoreDuplicates: true },
      );
    if (e) throw e;

    await page.goto("/connexion");
    await seConnecter(page, AMI_TEST);
    await expect(page).toHaveURL("/");
    await expect(
      page.getByText("Carte du jour", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: carte.titre, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(/^Prochaine carte dans (\d+ h \d{2}|\d+ min)$/),
    ).toBeVisible();
    await expect(page.getByText("À minuit, heure de Paris")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Ta carte du jour t'attend" }),
    ).toHaveCount(0);
    const liste = page.getByRole("list", { name: "Collections" });
    await expect(liste.getByRole("link")).toHaveCount(0);
    await expect(
      liste.getByText(`1 / ${collection.cartes.length}`, { exact: true }),
    ).toBeVisible();
  });
});
