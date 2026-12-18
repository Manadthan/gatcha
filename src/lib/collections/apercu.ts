// Collections du manifeste (scripts/collections.mjs) et libellés de la page Aperçu (US-10). Pur : testé sans base.

export type CarteDuManifeste = {
  id: string;
  numero: number;
  titre: string;
  carte: { petite: string; grande: string };
  fond: string;
};

export type CollectionDuManifeste = {
  slug: string;
  nom: string;
  oeuvre: string;
  accent: string;
  logo: string;
  cartes: CarteDuManifeste[];
};

export type Manifeste = {
  version: number;
  collections: CollectionDuManifeste[];
};

const DATE = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Paris",
});

/** « Publiée le 18 décembre 2026 » (date de Paris), ou « Pas encore publiée » (absente de la base, ADR-01). */
export function libellePublication(publieeLe: string | undefined): string {
  return publieeLe
    ? `Publiée le ${DATE.format(new Date(publieeLe))}`
    : "Pas encore publiée";
}

/** Carte affichée en grand ou en fond d'écran (`?carte=3`, `?fond=3`) ; null si absent ou inconnu. */
export function carteParNumero(
  collection: CollectionDuManifeste,
  numero: string | string[] | undefined,
): CarteDuManifeste | null {
  if (typeof numero !== "string" || !/^\d{1,2}$/.test(numero)) return null;
  return collection.cartes.find((c) => c.numero === Number(numero)) ?? null;
}
