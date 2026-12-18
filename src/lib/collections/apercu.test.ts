import { describe, expect, it } from "vitest";
import {
  carteParNumero,
  libellePublication,
  type CollectionDuManifeste,
} from "./apercu";

const collection: CollectionDuManifeste = {
  slug: "minish-cap",
  nom: "Minish Cap",
  oeuvre: "Zelda",
  accent: "#2f8a3c",
  logo: "/c/logo.webp",
  cartes: [1, 2, 3].map((numero) => ({
    id: `minish-cap-0${numero}`,
    numero,
    titre: `Carte ${numero}`,
    carte: { petite: "/c/a-360.webp", grande: "/c/a-1080.webp" },
    fond: "/c/a.jpg",
  })),
};

describe("libellePublication", () => {
  it("date de première publication, à l'heure de Paris", () => {
    expect(libellePublication("2026-12-18T23:30:00Z")).toBe(
      "Publiée le 19 décembre 2026",
    );
  });

  it("absente de la base : pas encore publiée", () => {
    expect(libellePublication(undefined)).toBe("Pas encore publiée");
  });
});

describe("carteParNumero", () => {
  it("trouve la carte par son numéro", () => {
    expect(carteParNumero(collection, "2")?.id).toBe("minish-cap-02");
  });

  it("rien pour un numéro absent, inconnu ou mal formé", () => {
    for (const fond of [undefined, "", "9", "2a", "-1", ["2"]]) {
      expect(carteParNumero(collection, fond)).toBeNull();
    }
  });
});
