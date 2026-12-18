import { expect, test } from "@playwright/test";
import { PROPRIETAIRE_TEST } from "./comptes";

// Connecté en propriétaire (connexion.setup.ts).
test.describe("Accueil d'attente (étapes 1 et 2)", () => {
  test("affiche la marque, l'initiale du compte et l'annonce, sans défilement de côté", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText("GATCHA", { exact: true })).toBeVisible();
    await expect(
      page.getByLabel(`Compte de ${PROPRIETAIRE_TEST.pseudo}`),
    ).toHaveText("P");
    await expect(
      page.getByRole("heading", {
        name: "Les premières cartes arrivent bientôt.",
        exact: true,
      }),
    ).toBeVisible();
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
