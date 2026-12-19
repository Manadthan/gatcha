// « Mes cartes » (US-07) : tes cartes par collection, les manquantes réduites à leur numéro. Pur : testé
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

export function mesCartes({
  collections,
  cartesPubliees,
  tirages,
}: {
  collections: CollectionDuManifeste[];
  cartesPubliees: CartePubliee[];
  /** Les tirages du membre (RLS : les siens). */
  tirages: TirageDeCarte[];
}): CollectionDeMesCartes[] {
  const publiees = new Set(cartesPubliees.map((c) => c.id));
  const tireLe = new Map(tirages.map((t) => [t.carte_id, t.tire_le]));
  const dernier = new Map<string, string>();

  const parCollection = collections.flatMap((collection) => {
    const cartes = collection.cartes
      .filter((c) => publiees.has(c.id))
      .sort((x, y) => x.numero - y.numero);
    if (cartes.length === 0) return [];
    const cases = cartes.map((carte): Case => {
      const le = tireLe.get(carte.id);
      if (!le) return { obtenue: false, numero: carte.numero };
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
  return parCollection;
}
