import { describe, expect, it } from "vitest";
import { accueil, type TirageLu } from "./accueil";
import type { CollectionDuManifeste } from "./apercu";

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

const toutesPubliees = (...cs: CollectionDuManifeste[]) =>
  cs.flatMap((c) =>
    c.cartes.map((carte) => ({ id: carte.id, collection: c.slug })),
  );

const maintenant = new Date("2026-12-18T12:00:00Z");
const tirage = (carte_id: string, jour: string, heure = "10:00"): TirageLu => ({
  carte_id,
  jour,
  tire_le: `${jour}T${heure}:00Z`,
});

describe("accueil", () => {
  it("progression, vignette = dernière carte obtenue, carte du jour", () => {
    const minish = collection("minish-cap", 4);
    const { lignes, carteDuJour, toutComplete } = accueil({
      collections: [minish],
      publiees: new Map([["minish-cap", "2026-12-01T00:00:00Z"]]),
      cartesPubliees: toutesPubliees(minish),
      tirages: [
        tirage("minish-cap-03", "2026-12-16"),
        tirage("minish-cap-01", "2026-12-18"),
      ],
      maintenant,
    });
    expect(lignes).toHaveLength(1);
    expect(lignes[0]).toMatchObject({
      obtenues: 2,
      total: 4,
      nouveau: false,
      complete: false,
    });
    expect(lignes[0]?.vignette?.id).toBe("minish-cap-01");
    expect(carteDuJour?.carte.id).toBe("minish-cap-01");
    expect(toutComplete).toBe(false);
  });

  it("propriétaire sans limite : pas de carte du jour, la progression reste", () => {
    const minish = collection("minish-cap", 4);
    const { lignes, carteDuJour } = accueil({
      collections: [minish],
      publiees: new Map([["minish-cap", "2026-12-01T00:00:00Z"]]),
      cartesPubliees: toutesPubliees(minish),
      tirages: [
        tirage("minish-cap-01", "2026-12-18", "09:00"),
        tirage("minish-cap-02", "2026-12-18", "10:00"),
      ],
      maintenant,
      illimite: true,
    });
    expect(carteDuJour).toBeNull();
    expect(lignes[0]).toMatchObject({ obtenues: 2, complete: false });
    expect(lignes[0]?.vignette?.id).toBe("minish-cap-02");
  });

  it("la carte du jour suit le jour de Paris (minuit passé à Paris, pas encore en UTC)", () => {
    const minish = collection("minish-cap", 2);
    const donnees = {
      collections: [minish],
      publiees: new Map([["minish-cap", "2026-12-01T00:00:00Z"]]),
      cartesPubliees: toutesPubliees(minish),
      tirages: [tirage("minish-cap-01", "2026-12-18")],
    };
    expect(
      accueil({ ...donnees, maintenant: new Date("2026-12-18T22:59:00Z") })
        .carteDuJour,
    ).not.toBeNull();
    expect(
      accueil({ ...donnees, maintenant: new Date("2026-12-18T23:01:00Z") })
        .carteDuJour,
    ).toBeNull();
  });

  it("ni les collections non publiées, ni les cartes pas encore publiées", () => {
    const minish = collection("minish-cap", 4);
    const brouillon = collection("dbz-13", 3);
    const { lignes } = accueil({
      collections: [minish, brouillon],
      publiees: new Map([["minish-cap", "2026-12-01T00:00:00Z"]]),
      // Cartes 1 à 3 publiées ; la 4 vient d'arriver par une PR pas encore mergée.
      cartesPubliees: toutesPubliees(minish).slice(0, 3),
      tirages: [],
      maintenant,
    });
    expect(lignes.map((l) => [l.collection.slug, l.total])).toEqual([
      ["minish-cap", 3],
    ]);
  });

  it("« Nouveau » : rien tiré et publiée depuis moins de 30 jours", () => {
    const a = collection("recente", 2);
    const b = collection("ancienne", 2);
    const c = collection("commencee", 2);
    const { lignes } = accueil({
      collections: [a, b, c],
      publiees: new Map([
        ["recente", "2026-12-10T00:00:00Z"],
        ["ancienne", "2026-11-01T00:00:00Z"],
        ["commencee", "2026-12-15T00:00:00Z"],
      ]),
      cartesPubliees: toutesPubliees(a, b, c),
      tirages: [tirage("commencee-01", "2026-12-16")],
      maintenant,
    });
    const nouveau = Object.fromEntries(
      lignes.map((l) => [l.collection.slug, l.nouveau]),
    );
    expect(nouveau).toEqual({
      recente: true,
      ancienne: false,
      commencee: false,
    });
  });

  it("ordre : « Nouveau » d'abord, puis de la plus récente à la plus ancienne, les complètes à la fin", () => {
    const cs = [
      "complete",
      "vieille",
      "nouvelle-a",
      "recente",
      "nouvelle-b",
    ].map((s) => collection(s, 1));
    const { lignes, toutComplete } = accueil({
      collections: cs,
      publiees: new Map([
        ["complete", "2026-12-17T00:00:00Z"],
        ["vieille", "2026-10-01T00:00:00Z"],
        ["nouvelle-a", "2026-12-05T00:00:00Z"],
        ["recente", "2026-11-10T00:00:00Z"],
        ["nouvelle-b", "2026-12-12T00:00:00Z"],
      ]),
      cartesPubliees: toutesPubliees(...cs),
      tirages: [tirage("complete-01", "2026-12-17")],
      maintenant,
    });
    expect(lignes.map((l) => l.collection.slug)).toEqual([
      "nouvelle-b",
      "nouvelle-a",
      "recente",
      "vieille",
      "complete",
    ]);
    expect(lignes.at(-1)?.complete).toBe(true);
    expect(toutComplete).toBe(false);
  });

  it("tout complété ; et sans aucune collection publiée", () => {
    const minish = collection("minish-cap", 1);
    const donnees = {
      collections: [minish],
      cartesPubliees: toutesPubliees(minish),
      tirages: [tirage("minish-cap-01", "2026-12-10")],
      maintenant,
    };
    expect(
      accueil({
        ...donnees,
        publiees: new Map([["minish-cap", "2026-12-01T00:00:00Z"]]),
      }),
    ).toMatchObject({ toutComplete: true, carteDuJour: null });
    expect(accueil({ ...donnees, publiees: new Map() })).toEqual({
      lignes: [],
      carteDuJour: null,
      toutComplete: false,
    });
  });
});
