import { expect, test, type Page } from "@playwright/test";

// La CI n'a pas d'iPhone : le partage natif est simulé. Le vrai essai se fait sur l'iPhone (#21).
type Partage = { name: string; type: string; size: number };
type Reponse = "ok" | "AbortError" | "NotAllowedError" | "absent";

async function simulerPartage(page: Page, reponse: Reponse) {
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
}

const partages = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { __partages: Partage[] }).__partages,
  );

test.describe("Essai du partage natif (ADR-06, #21)", () => {
  test("« Enregistrer » ouvre le partage avec le fichier JPEG", async ({
    page,
  }) => {
    await simulerPartage(page, "ok");
    await page.goto("/essai-partage");
    await page
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(
      page.getByRole("status").filter({ hasText: "C'est fait" }),
    ).toBeVisible();
    const vus = await partages(page);
    expect(vus).toHaveLength(1);
    expect(vus[0]).toMatchObject({
      name: "gatcha-essai.jpg",
      type: "image/jpeg",
    });
    expect(vus[0]!.size).toBeGreaterThan(50_000);
  });

  test("feuille de partage fermée : aucun message", async ({ page }) => {
    await simulerPartage(page, "AbortError");
    await page.goto("/essai-partage");
    await page
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect.poll(async () => (await partages(page)).length).toBe(1);
    await expect(
      page.getByRole("status").filter({ hasText: "échoué" }),
    ).toHaveCount(0);
  });

  test("partage refusé : message et appui long proposé", async ({ page }) => {
    await simulerPartage(page, "NotAllowedError");
    await page.goto("/essai-partage");
    await page
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "Le partage a échoué (NotAllowedError)" }),
    ).toBeVisible();
  });

  test("sans partage (ordinateur) : téléchargement de l'image", async ({
    page,
  }) => {
    await simulerPartage(page, "absent");
    await page.goto("/essai-partage");
    const telechargement = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    expect((await telechargement).suggestedFilename()).toBe("gatcha-essai.jpg");
    await expect(
      page.getByRole("status").filter({ hasText: "Image téléchargée." }),
    ).toBeVisible();
  });
});
