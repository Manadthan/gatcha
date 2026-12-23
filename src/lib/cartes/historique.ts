// « Mes cartes » (US-07) : tes cartes par collection (manquantes réduites à leur numéro) et par date. Pur : testé
// sans base ; les données viennent du manifeste (ADR-01) et de tes tirages (RLS).
import type {
  CarteDuManifeste,
  CollectionDuManifeste,
} from "../collections/apercu";

export type TirageDeCarte = { carte_id: string; tire_le: string };
export type CartePubliee = { id: string; collection: string };

/** Une case de la grille : la carte obtenue, ou seulement le numéro d'une manquante (rien de son image, ADR-02). */
export type Case =
  | { obtenue: true; carte: CarteDuManifeste; tireLe: string }
  | { obtenue: false; numero: number };

export type CollectionDeMesCartes = {
  collection: CollectionDuManifeste;
  obtenues: number;
  total: number;
  cases: Case[];
};

export type CarteParDate = {
  carte: CarteDuManifeste;
  collection: CollectionDuManifeste;
  total: number;
  tireLe: string;
};

export function mesCartes({
  collections,
  cartesPubliees,
  tirages,
}: {
  collections: CollectionDuManifeste[];
  cartesPubliees: CartePubliee[];
  /** Les tirages du membre (RLS : les siens). */
  tirages: TirageDeCarte[];
}): { parCollection: CollectionDeMesCartes[]; parDate: CarteParDate[] } {
  const publiees = new Set(cartesPubliees.map((c) => c.id));
  const tireLe = new Map(tirages.map((t) => [t.carte_id, t.tire_le]));
  const parDate: CarteParDate[] = [];
  const dernier = new Map<string, string>();

  const parCollection = collections.flatMap((collection) => {
    const cartes = collection.cartes
      .filter((c) => publiees.has(c.id))
      .sort((x, y) => x.numero - y.numero);
    if (cartes.length === 0) return [];
    const cases = cartes.map((carte): Case => {
      const le = tireLe.get(carte.id);
      if (!le) return { obtenue: false, numero: carte.numero };
      parDate.push({ carte, collection, total: cartes.length, tireLe: le });
      if (le > (dernier.get(collection.slug) ?? ""))
        dernier.set(collection.slug, le);
      return { obtenue: true, carte, tireLe: le };
    });
    return [
      {
        collection,
        obtenues: cases.filter((c) => c.obtenue).length,
        total: cartes.length,
        cases,
      },
    ];
  });

  // Collections du dernier tirage d'abord ; sans carte, à la fin (ordre du manifeste).
  parCollection.sort((x, y) =>
    (dernier.get(y.collection.slug) ?? "").localeCompare(
      dernier.get(x.collection.slug) ?? "",
    ),
  );
  parDate.sort((x, y) => y.tireLe.localeCompare(x.tireLe));
  return { parCollection, parDate };
}

const DATE = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  timeZone: "Europe/Paris",
});
const DATE_ANNEE = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Paris",
});
const ANNEE = new Intl.DateTimeFormat("fr-FR", {
  year: "numeric",
  timeZone: "Europe/Paris",
});

/** « 17 décembre » (heure de Paris) ; l'année seulement si ce n'est pas celle d'aujourd'hui. */
export function dateDuTirage(tireLe: string, maintenant = new Date()): string {
  const instant = new Date(tireLe);
  return ANNEE.format(instant) === ANNEE.format(maintenant)
    ? DATE.format(instant)
    : DATE_ANNEE.format(instant);
}

/**
 * Carte en grand (US-08) : la collection de la carte demandée et seulement **mes** cartes de cette collection, dans
 * l'ordre des numéros (on glisse de l'une à l'autre). `null` si la carte n'est pas à moi : page introuvable.
 */
export function collectionDeLaCarte(
  parCollection: CollectionDeMesCartes[],
  id: string,
): {
  collection: CollectionDuManifeste;
  total: number;
  cartes: { carte: CarteDuManifeste; tireLe: string }[];
  index: number;
} | null {
  for (const { collection, total, cases } of parCollection) {
    const cartes = cases.flatMap((c) =>
      c.obtenue ? [{ carte: c.carte, tireLe: c.tireLe }] : [],
    );
    const index = cartes.findIndex((c) => c.carte.id === id);
    if (index >= 0) return { collection, total, cartes, index };
  }
  return null;
}
