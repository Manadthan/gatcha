import { describe, expect, it } from "vitest";
import { confirmationValide, REQUETE_REMISE_A_ZERO } from "./remise-a-zero.mjs";

describe("confirmationValide", () => {
  it.each(["oui", " OUI ", "Oui"])("« %s » : effacement", (texte) => {
    expect(confirmationValide(texte)).toBe(true);
  });

  it.each(["", "non", "ouii", "o", undefined])("« %s » : rien", (texte) => {
    expect(confirmationValide(texte)).toBe(false);
  });
});

describe("REQUETE_REMISE_A_ZERO", () => {
  it("n'efface que les tirages du rôle propriétaire, dans le schéma gatcha", () => {
    expect(REQUETE_REMISE_A_ZERO).toContain("delete from gatcha.tirages t");
    expect(REQUETE_REMISE_A_ZERO).toContain("m.user_id = t.user_id");
    expect(REQUETE_REMISE_A_ZERO).toContain("m.role = 'proprietaire'");
  });
});
