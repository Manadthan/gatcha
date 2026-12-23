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

/**
 * Comptes du tirage (US-05), un par navigateur : Chromium et WebKit tournent en même temps en CI, et un compte
 * n'a qu'une carte par jour.
 */
export const COMPTES_TIRAGE = {
  "iphone-13": {
    email: "e2e-tirage-chromium@exemple.fr",
    password: "Mot-de-passe-e2e-45",
    pseudo: "Tirage-Chromium",
  },
  "iphone-13-webkit": {
    email: "e2e-tirage-webkit@exemple.fr",
    password: "Mot-de-passe-e2e-46",
    pseudo: "Tirage-WebKit",
  },
} as const;

/** Propriétaires du tirage sans limite (SPEC v1.2), un par navigateur comme COMPTES_TIRAGE. */
export const COMPTES_ILLIMITE = {
  "iphone-13": {
    email: "e2e-illimite-chromium@exemple.fr",
    password: "Mot-de-passe-e2e-47",
    pseudo: "Illimite-Chromium",
  },
  "iphone-13-webkit": {
    email: "e2e-illimite-webkit@exemple.fr",
    password: "Mot-de-passe-e2e-48",
    pseudo: "Illimite-WebKit",
  },
} as const;

/** Amis de « Mes cartes » (US-07), un par navigateur : leurs tirages sont écrits par le test (cartes.spec.ts). */
export const COMPTES_HISTORIQUE = {
  "iphone-13": {
    email: "e2e-histo-chromium@exemple.fr",
    password: "Mot-de-passe-e2e-49",
    pseudo: "Histo-Chromium",
  },
  "iphone-13-webkit": {
    email: "e2e-histo-webkit@exemple.fr",
    password: "Mot-de-passe-e2e-50",
    pseudo: "Histo-WebKit",
  },
} as const;

/** Amis de la carte en grand (US-08), un par navigateur (carte.spec.ts). */
export const COMPTES_CARTE = {
  "iphone-13": {
    email: "e2e-carte-chromium@exemple.fr",
    password: "Mot-de-passe-e2e-51",
    pseudo: "Carte-Chromium",
  },
  "iphone-13-webkit": {
    email: "e2e-carte-webkit@exemple.fr",
    password: "Mot-de-passe-e2e-52",
    pseudo: "Carte-WebKit",
  },
} as const;

/** Amis du fond d'écran (US-09), un par navigateur (fond.spec.ts). */
export const COMPTES_FOND = {
  "iphone-13": {
    email: "e2e-fond-chromium@exemple.fr",
    password: "Mot-de-passe-e2e-53",
    pseudo: "Fond-Chromium",
  },
  "iphone-13-webkit": {
    email: "e2e-fond-webkit@exemple.fr",
    password: "Mot-de-passe-e2e-54",
    pseudo: "Fond-WebKit",
  },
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
