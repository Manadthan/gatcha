import { describe, expect, it } from "vitest";
import {
  aAccesGatcha,
  adresseDeRetour,
  decider,
  estPagePublique,
  MESSAGE_IDENTIFIANTS,
  MESSAGE_TROP_D_ESSAIS,
  messageErreurConnexion,
} from "./acces";

const ami = { appMetadata: { provider: "email", sites: ["gatcha"] } };
const autreSite = { appMetadata: { sites: ["mon-site-sdlc", "sega-db"] } };

describe("aAccesGatcha (ADR-03)", () => {
  it("exige « gatcha » dans app_metadata.sites", () => {
    expect(
      aAccesGatcha({ sites: ["mon-site-sdlc", "sega-db", "gatcha"] }),
    ).toBe(true);
    expect(aAccesGatcha({ sites: ["mon-site-sdlc"] })).toBe(false);
    expect(aAccesGatcha({ sites: "gatcha" })).toBe(false);
    expect(aAccesGatcha({})).toBe(false);
    expect(aAccesGatcha(null)).toBe(false);
  });
});

describe("estPagePublique", () => {
  it("ouvre la connexion et les liens d'invitation seulement", () => {
    expect(estPagePublique("/connexion")).toBe(true);
    expect(estPagePublique("/bienvenue/abc")).toBe(true);
    expect(estPagePublique("/")).toBe(false);
    expect(estPagePublique("/cartes")).toBe(false);
    expect(estPagePublique("/connexion-pirate")).toBe(false);
  });
});

describe("adresseDeRetour", () => {
  it("garde une page du site", () => {
    expect(adresseDeRetour("/cartes/minish-cap-03?vue=fond")).toBe(
      "/cartes/minish-cap-03?vue=fond",
    );
  });

  it("refuse tout ce qui pourrait mener ailleurs", () => {
    for (const suite of [
      "https://pirate.example",
      "//pirate.example",
      "/\\pirate.example",
      "",
      null,
      undefined,
    ]) {
      expect(adresseDeRetour(suite)).toBe("/");
    }
  });

  it("ne renvoie pas vers la connexion elle-même", () => {
    expect(adresseDeRetour("/connexion?acces=refuse")).toBe("/");
  });
});

describe("messageErreurConnexion (US-03)", () => {
  it("ne dit pas lequel des deux champs est faux", () => {
    expect(messageErreurConnexion(400)).toBe(MESSAGE_IDENTIFIANTS);
    expect(messageErreurConnexion(undefined)).toBe(MESSAGE_IDENTIFIANTS);
  });

  it("signale le blocage après trop d'essais", () => {
    expect(messageErreurConnexion(429)).toBe(MESSAGE_TROP_D_ESSAIS);
  });
});

describe("decider (proxy)", () => {
  it("sans session : connexion, avec l'adresse demandée", () => {
    expect(decider("/", "", null)).toEqual({
      type: "rediriger",
      vers: "/connexion",
    });
    expect(decider("/cartes", "?vue=date", null)).toEqual({
      type: "rediriger",
      vers: "/connexion?suite=%2Fcartes%3Fvue%3Ddate",
    });
  });

  it("session d'un autre site : connexion avec un message", () => {
    expect(decider("/", "", autreSite)).toEqual({
      type: "rediriger",
      vers: "/connexion?acces=refuse",
    });
  });

  it("membre : la page s'ouvre, et la connexion renvoie à l'accueil", () => {
    expect(decider("/cartes", "", ami)).toEqual({ type: "continuer" });
    expect(decider("/connexion", "", ami)).toEqual({
      type: "rediriger",
      vers: "/",
    });
  });

  it("pages publiques : ouvertes sans session", () => {
    expect(decider("/connexion", "", null)).toEqual({ type: "continuer" });
    expect(decider("/connexion", "?acces=refuse", autreSite)).toEqual({
      type: "continuer",
    });
    expect(decider("/bienvenue/jeton", "", null)).toEqual({
      type: "continuer",
    });
  });
});
