import { describe, expect, it } from "vitest";
import { estAnnulation, modeEnregistrement } from "./enregistrer";

const fichier = new File([new Uint8Array([1, 2, 3])], "gatcha-essai.jpg", {
  type: "image/jpeg",
});

describe("modeEnregistrement", () => {
  it("partage quand le navigateur accepte le fichier (Safari iOS)", () => {
    const vus: ShareData[] = [];
    const nav = {
      share: async () => {},
      canShare: (d?: ShareData) => {
        vus.push(d ?? {});
        return true;
      },
    };
    expect(modeEnregistrement(nav, fichier)).toBe("partage");
    expect(vus[0]?.files?.[0]).toBe(fichier);
  });

  it("télécharge quand le navigateur refuse les fichiers", () => {
    const nav = { share: async () => {}, canShare: () => false };
    expect(modeEnregistrement(nav, fichier)).toBe("telechargement");
  });

  it("télécharge quand le partage n'existe pas (ordinateur)", () => {
    expect(modeEnregistrement({}, fichier)).toBe("telechargement");
    expect(modeEnregistrement({ share: async () => {} }, fichier)).toBe(
      "telechargement",
    );
  });
});

describe("estAnnulation", () => {
  it("reconnaît la feuille de partage fermée", () => {
    expect(estAnnulation(new DOMException("annulé", "AbortError"))).toBe(true);
  });

  it("garde les vraies erreurs", () => {
    expect(estAnnulation(new DOMException("refusé", "NotAllowedError"))).toBe(
      false,
    );
    expect(estAnnulation(new Error("autre"))).toBe(false);
  });
});
