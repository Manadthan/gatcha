// Enregistrement d'un fond d'écran (ADR-06) : partage natif avec le fichier si le navigateur le permet
// (Safari sur iPhone : « Enregistrer l'image » range l'image dans Photos), sinon téléchargement.

export type ModeEnregistrement = "partage" | "telechargement";

/** Ce que l'on utilise de `navigator` : les deux méthodes manquent sur beaucoup de navigateurs d'ordinateur. */
export interface NavigateurPartage {
  share?: (donnees: ShareData) => Promise<void>;
  canShare?: (donnees?: ShareData) => boolean;
}

export function modeEnregistrement(
  nav: NavigateurPartage,
  fichier: File,
): ModeEnregistrement {
  if (typeof nav.share !== "function" || typeof nav.canShare !== "function") {
    return "telechargement";
  }
  return nav.canShare({ files: [fichier] }) ? "partage" : "telechargement";
}

/** Fermer la feuille de partage sans rien choisir n'est pas une erreur à montrer. */
export function estAnnulation(erreur: unknown): boolean {
  return erreur instanceof DOMException && erreur.name === "AbortError";
}
