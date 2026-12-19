// Résultat d'un tirage (US-05) : carte renvoyée par tirer() retrouvée dans le manifeste, messages d'erreur. Pur.
import type {
  CarteDuManifeste,
  CollectionDuManifeste,
} from "../collections/apercu";

/**
 * La carte tirée et sa collection. Déjà tirée aujourd'hui (autre onglet, autre appareil), tirer() renvoie la carte
 * du jour, qui peut venir d'une autre collection : on la cherche partout.
 */
export function carteTiree(
  collections: CollectionDuManifeste[],
  id: string,
): { carte: CarteDuManifeste; collection: CollectionDuManifeste } | null {
  for (const collection of collections) {
    const carte = collection.cartes.find((c) => c.id === id);
    if (carte) return { carte, collection };
  }
  return null;
}

/** Codes renvoyés par gatcha.tirer() (migration 0003) → message pour l'ami. */
export function messageErreurTirage(code: string | undefined): string {
  switch (code) {
    case "P0001":
      return "Tu as déjà toutes les cartes de cette collection.";
    case "P0002":
      return "Cette collection n'existe pas ou n'est pas encore publiée.";
    case "42501":
      return "Ton compte n'a pas accès au tirage.";
    default:
      return "Le tirage n'a pas marché. Réessaie dans un instant.";
  }
}
