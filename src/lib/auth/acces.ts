// Règles d'accès aux pages (US-03, ADR-03), pures : utilisées par src/proxy.ts et la page de connexion.

/** Nom de Gatcha dans app_metadata.sites (ADR-03), posé par le serveur seul. */
export const SITE = "gatcha";

export const MESSAGE_IDENTIFIANTS = "E-mail ou mot de passe incorrect.";
export const MESSAGE_TROP_D_ESSAIS =
  "Trop d'essais : réessaie dans quelques minutes.";
export const MESSAGE_ACCES_REFUSE = "Ce compte n'a pas accès à Gatcha.";

/** Pages ouvertes sans session : la connexion et les liens d'invitation (étape 6). */
export function estPagePublique(chemin: string): boolean {
  return chemin === "/connexion" || chemin.startsWith("/bienvenue/");
}

/** Le compte porte « gatcha » dans app_metadata.sites (ADR-03). */
export function aAccesGatcha(appMetadata: unknown): boolean {
  if (typeof appMetadata !== "object" || appMetadata === null) return false;
  const sites = (appMetadata as { sites?: unknown }).sites;
  return Array.isArray(sites) && sites.includes(SITE);
}

/** Adresse où revenir après la connexion : une page du site seulement (jamais un autre site). */
export function adresseDeRetour(suite: string | null | undefined): string {
  if (
    !suite ||
    !suite.startsWith("/") ||
    suite.startsWith("//") ||
    suite.includes("\\")
  )
    return "/";
  if (suite === "/connexion" || suite.startsWith("/connexion?")) return "/";
  return suite;
}

/** Un seul message quel que soit le champ faux (US-03) ; un autre pour le blocage après trop d'essais. */
export function messageErreurConnexion(statut: number | undefined): string {
  return statut === 429 ? MESSAGE_TROP_D_ESSAIS : MESSAGE_IDENTIFIANTS;
}

export type Decision =
  { type: "continuer" } | { type: "rediriger"; vers: string };

/**
 * Ce que fait le proxy pour une page : `utilisateur` est null sans session valide.
 * Sans session → connexion (avec l'adresse demandée) ; session sans accès → connexion avec un message.
 */
export function decider(
  chemin: string,
  recherche: string,
  utilisateur: { appMetadata: unknown } | null,
): Decision {
  const autorise =
    utilisateur !== null && aAccesGatcha(utilisateur.appMetadata);
  if (estPagePublique(chemin)) {
    return chemin === "/connexion" && autorise
      ? { type: "rediriger", vers: "/" }
      : { type: "continuer" };
  }
  if (utilisateur === null) {
    const demande = chemin + recherche;
    return {
      type: "rediriger",
      vers:
        demande === "/"
          ? "/connexion"
          : `/connexion?suite=${encodeURIComponent(demande)}`,
    };
  }
  if (!autorise) return { type: "rediriger", vers: "/connexion?acces=refuse" };
  return { type: "continuer" };
}
