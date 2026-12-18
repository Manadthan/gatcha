import { readFileSync } from "node:fs";
import { expect, test, type Locator } from "@playwright/test";
import { AMI_TEST, PROPRIETAIRE_TEST, seConnecter } from "./comptes";

// Le test lit le manifeste au lieu de nommer une collection : il couvre chaque collection ajoutée au dépôt sans être
// modifié (docs/avancement/etape-03.md, PR 4).
type Manifeste = {
  collections: {
    slug: string;
    nom: string;
    cartes: { numero: number; titre: string }[];
  }[];
};
const { collections }: Manifeste = JSON.parse(
  readFileSync("src/lib/collections/manifeste.json", "utf8"),
);

const imageChargee = (image: Locator) =>
  expect
    .poll(() =>
      image.evaluate(
        (img: HTMLImageElement) => img.complete && img.naturalWidth,
      ),
    )
    .toBeGreaterThan(0);

test.describe("Aperçu (US-10), propriétaire", () => {
  test("liste toutes les collections du dépôt, depuis le menu du compte", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByLabel(`Compte de ${PROPRIETAIRE_TEST.pseudo}`).click();
    await page.getByRole("link", { name: "Aperçu", exact: true }).click();
    await expect(page).toHaveURL("/apercu");
    await expect(page.getByRole("heading", { name: "Aperçu" })).toBeVisible();
    if (collections.length === 0) {
      await expect(
        page.getByText("Aucune collection dans le dépôt."),
      ).toBeVisible();
    }
    for (const c of collections) {
      await expect(
        page.getByRole("link", { name: new RegExp(c.nom) }),
      ).toBeVisible();
    }
  });

  for (const c of collections) {
    test(`${c.slug} : toutes les cartes, en grand et en fond d'écran`, async ({
      page,
    }) => {
      await page.goto(`/apercu/${c.slug}`);
      await expect(page.getByRole("heading", { name: c.nom })).toBeVisible();
      for (const carte of c.cartes) {
        const lien = page.getByRole("link", {
          name: `Carte en grand : ${carte.titre}`,
          exact: true,
        });
        const image = lien.getByRole("img", { name: carte.titre, exact: true });
        await lien.scrollIntoViewIfNeeded();
        await imageChargee(image);
        await expect(lien).toContainText(
          `N° ${carte.numero} / ${c.cartes.length}`,
        );
        // Toucher la carte : en grand ; toucher la carte en grand : son fond d'écran.
        await lien.click();
        const enGrand = page.getByRole("dialog", {
          name: `Carte : ${carte.titre}`,
        });
        await imageChargee(
          enGrand.getByRole("img", { name: carte.titre, exact: true }),
        );
        await enGrand
          .getByRole("link", {
            name: `Fond d'écran : ${carte.titre}`,
            exact: true,
          })
          .click();
        await expect(enGrand).toBeHidden();
        const fond = page.getByRole("dialog", {
          name: `Fond d'écran : ${carte.titre}`,
        });
        await imageChargee(fond.getByRole("img"));
        await fond.getByRole("link", { name: "Fermer", exact: true }).click();
        await expect(fond).toBeHidden();
      }
    });
  }

  test("une collection inconnue : page introuvable", async ({ page }) => {
    await page.goto("/apercu/inconnue");
    await expect(
      page.getByRole("heading", { name: "Page introuvable" }),
    ).toBeVisible();
  });
});

test.describe("Aperçu, ami", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("un ami n'a pas le lien et reçoit une page introuvable", async ({
    page,
  }) => {
    await page.goto("/connexion");
    await seConnecter(page, AMI_TEST);
    await expect(page).toHaveURL("/");
    await page.getByLabel(`Compte de ${AMI_TEST.pseudo}`).click();
    await expect(
      page.getByRole("button", { name: "Se déconnecter" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Aperçu", exact: true }),
    ).toHaveCount(0);
    const reponse = await page.goto("/apercu");
    expect(reponse?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "Page introuvable" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Aperçu" })).toHaveCount(0);
  });
});
