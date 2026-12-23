import { describe, expect, it } from "vitest";
import { aideDejaVue, CLE_AIDE, marquerAideVue } from "./aide";

const memoire = () => {
  const valeurs = new Map<string, string>();
  return {
    getItem: (cle: string) => valeurs.get(cle) ?? null,
    setItem: (cle: string, valeur: string) => void valeurs.set(cle, valeur),
  };
};

const refuse = {
  getItem: () => {
    throw new DOMException("refusé", "SecurityError");
  },
  setItem: () => {
    throw new DOMException("plein", "QuotaExceededError");
  },
};

describe("aide du fond d'écran", () => {
  it("pas encore vue, puis vue une fois marquée", () => {
    const stockage = memoire();
    expect(aideDejaVue(stockage)).toBe(false);
    marquerAideVue(stockage);
    expect(aideDejaVue(stockage)).toBe(true);
    expect(stockage.getItem(CLE_AIDE)).toBe("1");
  });

  it("stockage refusé (navigation privée) ou absent : aucune erreur, l'aide revient", () => {
    expect(() => marquerAideVue(refuse)).not.toThrow();
    expect(aideDejaVue(refuse)).toBe(false);
    expect(aideDejaVue(null)).toBe(false);
    expect(() => marquerAideVue(undefined)).not.toThrow();
  });
});
