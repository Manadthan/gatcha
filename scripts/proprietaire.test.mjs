import { describe, expect, it } from "vitest";
import { requeteProprietaire } from "./proprietaire.mjs";

describe("requeteProprietaire", () => {
  it("vise le compte par son e-mail et donne les trois sites", () => {
    const sql = requeteProprietaire(" Moi@Exemple.fr ", "Patron");
    expect(sql).toContain("lower(email) = lower('Moi@Exemple.fr')");
    expect(sql).toContain("'mon-site-sdlc', 'sega-db', 'gatcha'");
    expect(sql).toContain("values (compte, 'Patron', 'proprietaire')");
  });

  it("refuse un e-mail qui pourrait sortir de la chaîne SQL", () => {
    expect(() => requeteProprietaire("a'b@exemple.fr", "Patron")).toThrow(
      "E-mail invalide.",
    );
    expect(() => requeteProprietaire("pas-un-email", "Patron")).toThrow(
      "E-mail invalide.",
    );
  });

  it("refuse un pseudo hors de la règle de gatcha.membres", () => {
    expect(() => requeteProprietaire("moi@exemple.fr", "Pa'tron")).toThrow(
      "Pseudo invalide",
    );
    expect(() => requeteProprietaire("moi@exemple.fr", "ab")).toThrow(
      "Pseudo invalide",
    );
  });
});
