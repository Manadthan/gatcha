import { expect, type Page } from "@playwright/test";

/** Comptes fictifs, créés uniquement sur la base Supabase locale et jetable des tests (global-setup.ts). */
export const PROPRIETAIRE_TEST = {
  email: "e2e@exemple.fr",
  password: "Mot-de-passe-e2e-42",
  pseudo: "Patron",
} as const;

/** Ami invité : accès « gatcha », rôle « ami » (pas propriétaire). */
export const AMI_TEST = {
  email: "e2e-ami@exemple.fr",
  password: "Mot-de-passe-e2e-44",
  pseudo: "Lea-64",
} as const;

/** Compte d'un autre site du projet (ADR-03) : app_metadata.sites sans « gatcha ». */
export const AUTRE_SITE_TEST = {
  email: "e2e-autre-site@exemple.fr",
  password: "Mot-de-passe-e2e-43",
} as const;

/** Session du propriétaire, ouverte une fois (connexion.setup.ts) et reprise par les autres tests. */
export const SESSION_PROPRIETAIRE = "tests/e2e/.auth/proprietaire.json";

export async function seConnecter(
  page: Page,
  compte: { email: string; password: string },
) {
  await page.getByLabel("Adresse e-mail").fill(compte.email);
  await page.getByLabel("Mot de passe").fill(compte.password);
  const bouton = page.getByRole("button", {
    name: "Se connecter",
    exact: true,
  });
  // Attendre que React ait pris la main sur le bouton, sinon le formulaire part sans JavaScript (vu dans nintendo-db).
  await expect
    .poll(() =>
      bouton.evaluate((el) =>
        Object.keys(el).some((k) => k.startsWith("__reactProps$")),
      ),
    )
    .toBe(true);
  await bouton.click();
}
