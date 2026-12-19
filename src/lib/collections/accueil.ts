// Lignes de l'accueil (US-04) : collections publiées, progression, « Nouveau », « Complète », ordre, carte du jour.
// Pur : testé sans base ; les données viennent du manifeste (ADR-01) et de la base (charger.ts).
import type { CarteDuManifeste, CollectionDuManifeste } from "./apercu";
import { jourDeParis } from "../tirage/jour";

export type TirageLu = { carte_id: string; jour: string; tire_le: string };
export type CartePubliee = { id: string; collection: string };

export type LigneAccueil = {
  collection: CollectionDuManifeste;
  obtenues: number;
  total: number;
  /** Rien tiré dedans, publiée depuis moins de 30 jours (US-04). */
  nouveau: boolean;
  complete: boolean;
  /** Dernière carte obtenue (vignette de la ligne) ; sinon dos de carte. */
  vignette: CarteDuManifeste | null;
};

export type Accueil = {
  lignes: LigneAccueil[];
  carteDuJour: {
    carte: CarteDuManifeste;
    collection: CollectionDuManifeste;
  } | null;
  /** Au moins une collection, et toutes complètes (« Tu as toutes les cartes ! »). */
  toutComplete: boolean;
};

const TRENTE_JOURS = 30 * 24 * 3_600_000;

export function accueil({
  collections,
  publiees,
  cartesPubliees,
  tirages,
  maintenant,
  illimite = false,
}: {
  collections: CollectionDuManifeste[];
  /** Date de première publication par collection (absente : pas encore publiée). */
  publiees: Map<string, string>;
  cartesPubliees: CartePubliee[];
  /** Les tirages du membre (RLS : les siens). */
  tirages: TirageLu[];
  maintenant: Date;
  /** Propriétaire : pas de limite par jour (SPEC v1.2), donc jamais de « carte du jour » qui bloque le tirage. */
  illimite?: boolean;
}): Accueil {
  const publieesParId = new Set(cartesPubliees.map((c) => c.id));
  const tirageParCarte = new Map(tirages.map((t) => [t.carte_id, t]));
  const aujourdHui = jourDeParis(maintenant);
  let carteDuJour: Accueil["carteDuJour"] = null;

  const lignes = collections.flatMap((collection) => {
    const publieeLe = publiees.get(collection.slug);
    if (!publieeLe) return [];
    // Une carte compte si elle est publiée et a ses images dans le manifeste.
    const cartes = collection.cartes.filter((c) => publieesParId.has(c.id));
    if (cartes.length === 0) return [];
    const obtenues = cartes
      .filter((c) => tirageParCarte.has(c.id))
      .sort((x, y) =>
        tirageParCarte
          .get(y.id)!
          .tire_le.localeCompare(tirageParCarte.get(x.id)!.tire_le),
      );
    for (const carte of obtenues) {
      if (!illimite && tirageParCarte.get(carte.id)!.jour === aujourdHui)
        carteDuJour = { carte, collection };
    }
    const recente =
      maintenant.getTime() - new Date(publieeLe).getTime() < TRENTE_JOURS;
    return [
      {
        ligne: {
          collection,
          obtenues: obtenues.length,
          total: cartes.length,
          nouveau: obtenues.length === 0 && recente,
          complete: obtenues.length === cartes.length,
          vignette: obtenues[0] ?? null,
        },
        publieeLe,
      },
    ];
  });

  // « Nouveau » d'abord, puis les autres de la plus récente à la plus ancienne, les complètes à la fin.
  const rang = (l: LigneAccueil) => (l.nouveau ? 0 : l.complete ? 2 : 1);
  lignes.sort(
    (x, y) =>
      rang(x.ligne) - rang(y.ligne) || y.publieeLe.localeCompare(x.publieeLe),
  );

  const resultat = lignes.map((l) => l.ligne);
  return {
    lignes: resultat,
    carteDuJour,
    toutComplete: resultat.length > 0 && resultat.every((l) => l.complete),
  };
}
