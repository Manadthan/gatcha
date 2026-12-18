import { describe, expect, it } from "vitest";
import { fichierSource, idCarte, lireCollection } from "./format";

const valide = {
  nom: "The Minish Cap",
  oeuvre: "The Legend of Zelda: The Minish Cap (2004)",
  accent: "#2f8a3c",
  cartes: [
    { numero: 1, titre: "Le cube de glace", cadrage: { x: 40, y: 55 } },
    { numero: 2, titre: "Au-dessus de la lave" },
  ],
};

function erreurs(donnees: unknown, slug = "minish-cap"): string[] {
  const lecture = lireCollection(slug, donnees);
  return lecture.ok ? [] : lecture.erreurs;
}

describe("lireCollection (US-10)", () => {
  it("lit une collection valide ; cadrage au centre par défaut", () => {
    const lecture = lireCollection("minish-cap", valide);
    expect(lecture).toEqual({
      ok: true,
      collection: {
        slug: "minish-cap",
        nom: "The Minish Cap",
        oeuvre: "The Legend of Zelda: The Minish Cap (2004)",
        accent: "#2f8a3c",
        cartes: [
          { numero: 1, titre: "Le cube de glace", cadrage: { x: 40, y: 55 } },
          {
            numero: 2,
            titre: "Au-dessus de la lave",
            cadrage: { x: 50, y: 50 },
          },
        ],
      },
    });
  });

  it("refuse une carte sans titre (US-10)", () => {
    const cartes = [{ numero: 1, titre: "  " }];
    expect(erreurs({ ...valide, cartes })).toEqual([
      "minish-cap : carte 1 : titre manquant (40 caractères au plus).",
    ]);
  });

  it("refuse deux cartes au même numéro (US-10), et les trous dans la numérotation", () => {
    const doublon = [
      { numero: 1, titre: "A" },
      { numero: 1, titre: "B" },
    ];
    expect(erreurs({ ...valide, cartes: doublon })).toEqual([
      "minish-cap : carte 2 : numéro 1 déjà pris par une autre carte.",
    ]);
    const trou = [
      { numero: 1, titre: "A" },
      { numero: 3, titre: "C" },
    ];
    expect(erreurs({ ...valide, cartes: trou })).toEqual([
      "minish-cap : carte 2 : numéro 3 hors de l'ordre (1, 2, 3… sans trou).",
    ]);
    expect(
      erreurs({ ...valide, cartes: [{ numero: 1.5, titre: "A" }] }),
    ).toEqual(["minish-cap : carte 1 : numéro entier de 1 à 99 attendu."]);
  });

  it("refuse un cadrage hors de l'image ou mal écrit", () => {
    for (const cadrage of [
      { x: 120, y: 50 },
      { x: 50 },
      { x: "50", y: 50 },
      { x: 50, y: 50, z: 1 },
    ]) {
      expect(
        erreurs({ ...valide, cartes: [{ numero: 1, titre: "A", cadrage }] }),
      ).toEqual([
        'minish-cap : carte 1 : cadrage attendu sous la forme { "x": 0 à 100, "y": 0 à 100 }.',
      ]);
    }
  });

  it("refuse un champ inconnu (faute de frappe) plutôt que de l'ignorer", () => {
    expect(erreurs({ ...valide, couleur: "#fff" })).toEqual([
      "minish-cap : champ inconnu « couleur ».",
    ]);
    expect(
      erreurs({ ...valide, cartes: [{ numero: 1, titre: "A", titr: "B" }] }),
    ).toEqual(["minish-cap : carte 1 : champ inconnu « titr »."]);
  });

  it("donne toutes les erreurs d'un coup", () => {
    expect(
      erreurs({ nom: "", accent: "vert", cartes: [] }, "Minish Cap"),
    ).toEqual([
      "Minish Cap : nom de dossier attendu en minuscules et tirets (minish-cap).",
      "Minish Cap : nom manquant (30 caractères au plus).",
      "Minish Cap : œuvre manquante (60 caractères au plus).",
      "Minish Cap : couleur d'accent attendue sous la forme #2f8a3c (minuscules).",
      "Minish Cap : au moins une carte attendue.",
    ]);
    expect(erreurs(null)).toEqual([
      "minish-cap : collection.json doit contenir un objet.",
    ]);
  });
});

describe("noms dérivés du numéro", () => {
  it("identifiant de carte et illustration sur 2 chiffres (ADR-01)", () => {
    expect(idCarte("minish-cap", 3)).toBe("minish-cap-03");
    expect(idCarte("minish-cap", 12)).toBe("minish-cap-12");
    expect(fichierSource(3)).toBe("sources/03.jpg");
  });
});
