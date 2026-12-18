import { expect, test } from "@playwright/test";
import { AUTRE_SITE_TEST, PROPRIETAIRE_TEST, seConnecter } from "./comptes";

// US-03 : ces tests partent sans session (chacun ouvre la sienne, si besoin).
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Connexion (US-03)", () => {
  test("sans session, toute page renvoie vers la connexion (maquette 09)", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveURL("/connexion");
    await expect(
      page.getByRole("heading", { name: "GATCHA", exact: true }),
    ).toBeVisible();
    await expect(page.getByLabel("Adresse e-mail")).toBeVisible();
    await expect(page.getByLabel("Mot de passe")).toBeVisible();
    await expect(
      page.getByText("Projet de fan, non affilié aux ayants droit des œuvres."),
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
    const largeur = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(largeur).toBeLessThanOrEqual(390);

    await page.goto("/essai-partage");
    await expect(page).toHaveURL("/connexion?suite=%2Fessai-partage");
  });

  test("mauvais mot de passe ou e-mail inconnu : un seul message", async ({
    page,
  }) => {
    await page.goto("/connexion");
    for (const compte of [
      { email: PROPRIETAIRE_TEST.email, password: "pas-le-bon" },
      { email: "inconnu@exemple.fr", password: PROPRIETAIRE_TEST.password },
    ]) {
      await seConnecter(page, compte);
      await expect(
        page
          .getByRole("alert")
          .filter({ hasText: "E-mail ou mot de passe incorrect." }),
      ).toBeVisible();
      await expect(page).toHaveURL("/connexion");
    }
  });

  test("connexion : retour à la page demandée, session gardée des mois", async ({
    page,
  }) => {
    await page.goto("/essai-partage");
    await seConnecter(page, PROPRIETAIRE_TEST);
    await expect(page).toHaveURL("/essai-partage");

    // Cookie de session persistant (pas un cookie de session du navigateur) : il survit à la fermeture de Safari.
    const cookies = await page.context().cookies();
    const session = cookies.filter((c) => c.name.includes("auth-token"));
    expect(session.length).toBeGreaterThan(0);
    const dansSixMois = Date.now() / 1000 + 180 * 24 * 3600;
    for (const c of session) expect(c.expires).toBeGreaterThan(dansSixMois);

    // Déjà connecté : la page de connexion renvoie à l'accueil.
    await page.goto("/connexion");
    await expect(page).toHaveURL("/");
  });

  test("compte d'un autre site : refusé, aucune session gardée", async ({
    page,
  }) => {
    await page.goto("/connexion");
    await seConnecter(page, AUTRE_SITE_TEST);
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Ce compte n'a pas accès à Gatcha." }),
    ).toBeVisible();
    await page.goto("/");
    await expect(page).toHaveURL("/connexion");
  });

  test("« Se déconnecter » ferme la session de cet appareil", async ({
    page,
  }) => {
    await page.goto("/connexion");
    await seConnecter(page, PROPRIETAIRE_TEST);
    await expect(page).toHaveURL("/");
    await page.getByLabel(`Compte de ${PROPRIETAIRE_TEST.pseudo}`).click();
    await page
      .getByRole("button", { name: "Se déconnecter", exact: true })
      .click();
    await expect(page).toHaveURL("/connexion");
    await page.goto("/");
    await expect(page).toHaveURL("/connexion");
  });
});
