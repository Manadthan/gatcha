import { describe, expect, it } from "vitest";
import type { CollectionDuManifeste } from "../collections/apercu";
import { carteTiree, messageErreurTirage } from "./resultat";

const collection = (slug: string, n: number): CollectionDuManifeste => ({
  slug,
  nom: slug,
  oeuvre: "",
  accent: "#000000",
  logo: "",
  cartes: Array.from({ length: n }, (_, i) => ({
    id: `${slug}-0${i + 1}`,
    numero: i + 1,
    titre: `${slug} ${i + 1}`,
    carte: { petite: "", grande: "" },
    fond: "",
  })),
});

describe("carteTiree", () => {
  const collections = [collection("zelda", 2), collection("bebop", 3)];

  it("retrouve la carte et sa collection", () => {
    const r = carteTiree(collections, "zelda-02");
    expect(r?.carte.titre).toBe("zelda 2");
    expect(r?.collection.slug).toBe("zelda");
  });

  it("cherche dans toutes les collections (carte du jour d'une autre collection)", () => {
    expect(carteTiree(collections, "bebop-03")?.collection.slug).toBe("bebop");
  });

  it("carte absente du manifeste : null", () => {
    expect(carteTiree(collections, "dbz-01")).toBeNull();
  });
});

describe("messageErreurTirage", () => {
  it.each([
    ["P0001", "Tu as déjà toutes les cartes de cette collection."],
    ["P0002", "Cette collection n'existe pas ou n'est pas encore publiée."],
    ["42501", "Ton compte n'a pas accès au tirage."],
    [undefined, "Le tirage n'a pas marché. Réessaie dans un instant."],
    ["08006", "Le tirage n'a pas marché. Réessaie dans un instant."],
  ])("%s", (code, message) => {
    expect(messageErreurTirage(code)).toBe(message);
  });
});
