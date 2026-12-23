import { describe, expect, it } from "vitest";
import type { CollectionDuManifeste } from "../collections/apercu";
import { collectionDeLaCarte, dateDuTirage, mesCartes } from "./historique";

const collection = (slug: string, nombre: number): CollectionDuManifeste => ({
  slug,
  nom: slug,
  oeuvre: "Œuvre",
  accent: "#2f8a3c",
  logo: `/c/${slug}-logo.webp`,
  cartes: Array.from({ length: nombre }, (_, i) => {
    const id = `${slug}-${String(i + 1).padStart(2, "0")}`;
    return {
      id,
      numero: i + 1,
      titre: `Carte ${i + 1}`,
      carte: { petite: `/c/${id}-360.webp`, grande: `/c/${id}-1080.webp` },
      fond: `/c/${id}.jpg`,
    };
  }),
});
const publiees = (...cs: CollectionDuManifeste[]) =>
  cs.flatMap((c) => c.cartes.map((k) => ({ id: k.id, collection: c.slug })));

describe("mesCartes", () => {
  const minish = collection("minish-cap", 4);
  const bebop = collection("bebop", 2);

  it("par collection : ordre des numéros, manquantes réduites à leur numéro", () => {
    const { parCollection } = mesCartes({
      collections: [minish],
      cartesPubliees: publiees(minish),
      tirages: [
        { carte_id: "minish-cap-03", tire_le: "2026-12-17T10:00:00Z" },
        { carte_id: "minish-cap-01", tire_le: "2026-12-18T10:00:00Z" },
      ],
    });
    const [zelda] = parCollection;
    expect(zelda).toMatchObject({ obtenues: 2, total: 4 });
    expect(zelda?.cases).toEqual([
      expect.objectContaining({
        obtenue: true,
        tireLe: "2026-12-18T10:00:00Z",
      }),
      { obtenue: false, numero: 2 },
      expect.objectContaining({
        obtenue: true,
        tireLe: "2026-12-17T10:00:00Z",
      }),
      { obtenue: false, numero: 4 },
    ]);
  });

  it("une manquante ne porte ni titre ni image (ADR-02)", () => {
    const { parCollection } = mesCartes({
      collections: [minish],
      cartesPubliees: publiees(minish),
      tirages: [],
    });
    expect(JSON.stringify(parCollection[0]?.cases)).not.toContain("/c/");
    expect(JSON.stringify(parCollection[0]?.cases)).not.toContain("Carte");
  });

  it("seulement les cartes publiées ; collection sans carte publiée absente", () => {
    const { parCollection } = mesCartes({
      collections: [minish, bebop],
      cartesPubliees: publiees(minish).slice(0, 3),
      tirages: [],
    });
    expect(parCollection.map((c) => [c.collection.slug, c.total])).toEqual([
      ["minish-cap", 3],
    ]);
  });

  it("collections du dernier tirage d'abord, sans carte à la fin", () => {
    const dbz = collection("dbz", 3);
    const { parCollection } = mesCartes({
      collections: [dbz, minish, bebop],
      cartesPubliees: publiees(dbz, minish, bebop),
      tirages: [
        { carte_id: "minish-cap-01", tire_le: "2026-12-16T10:00:00Z" },
        { carte_id: "bebop-02", tire_le: "2026-12-18T10:00:00Z" },
      ],
    });
    expect(parCollection.map((c) => c.collection.slug)).toEqual([
      "bebop",
      "minish-cap",
      "dbz",
    ]);
  });

  it("par date : de la plus récente à la plus ancienne, toutes collections", () => {
    const { parDate } = mesCartes({
      collections: [minish, bebop],
      cartesPubliees: publiees(minish, bebop),
      tirages: [
        { carte_id: "minish-cap-02", tire_le: "2026-12-16T10:00:00Z" },
        { carte_id: "bebop-01", tire_le: "2026-12-18T10:00:00Z" },
        { carte_id: "minish-cap-04", tire_le: "2026-12-17T10:00:00Z" },
      ],
    });
    expect(parDate.map((c) => [c.carte.id, c.total])).toEqual([
      ["bebop-01", 2],
      ["minish-cap-04", 4],
      ["minish-cap-02", 4],
    ]);
  });
});

describe("dateDuTirage", () => {
  const maintenant = new Date("2026-12-19T12:00:00Z");

  it("jour et mois, à l'heure de Paris", () => {
    expect(dateDuTirage("2026-12-17T10:00:00Z", maintenant)).toBe(
      "17 décembre",
    );
    // 23 h 30 UTC le 17 = 0 h 30 le 18 à Paris.
    expect(dateDuTirage("2026-12-17T23:30:00Z", maintenant)).toBe(
      "18 décembre",
    );
  });

  it("l'année seulement si ce n'est pas l'année en cours", () => {
    expect(dateDuTirage("2025-12-17T10:00:00Z", maintenant)).toBe(
      "17 décembre 2025",
    );
  });
});

describe("collectionDeLaCarte", () => {
  const minish = collection("minish-cap", 4);
  const { parCollection } = mesCartes({
    collections: [minish],
    cartesPubliees: publiees(minish),
    tirages: [
      { carte_id: "minish-cap-04", tire_le: "2026-12-16T10:00:00Z" },
      { carte_id: "minish-cap-02", tire_le: "2026-12-17T10:00:00Z" },
    ],
  });

  it("mes cartes de la collection, dans l'ordre des numéros, et la position de la carte demandée", () => {
    const trouvee = collectionDeLaCarte(parCollection, "minish-cap-04");
    expect(trouvee?.cartes.map((c) => c.carte.id)).toEqual([
      "minish-cap-02",
      "minish-cap-04",
    ]);
    expect(trouvee).toMatchObject({ total: 4, index: 1 });
  });

  it("carte manquante ou inconnue : rien (page introuvable)", () => {
    expect(collectionDeLaCarte(parCollection, "minish-cap-01")).toBeNull();
    expect(collectionDeLaCarte(parCollection, "inconnue")).toBeNull();
  });
});
