import { describe, expect, it } from "vitest";
import { agrandissement, decoupe, FORMAT_CARTE, FORMAT_FOND } from "./cadrage";

const centre = { x: 50, y: 50 };

describe("decoupe", () => {
  // Illustration de l'essai du 17/12 (carte 1) : 1179 × 1592, en hauteur mais plus large qu'un écran d'iPhone.
  it("fond d'écran : toute la hauteur, largeur au format 1179 × 2556, centré", () => {
    expect(decoupe(1179, 1592, FORMAT_FOND, centre)).toEqual({
      left: 223,
      top: 0,
      width: 734,
      height: 1592,
    });
  });

  it("carte : presque toute la largeur (63 × 88)", () => {
    expect(decoupe(1179, 1592, FORMAT_CARTE, centre)).toEqual({
      left: 20,
      top: 0,
      width: 1140,
      height: 1592,
    });
  });

  it("suit le point de cadrage, et se colle au bord au lieu de sortir de l'image", () => {
    // x = 40 % : milieu à 471,6 px, moins la demi-largeur (367 px).
    expect(decoupe(1179, 1592, FORMAT_FOND, { x: 40, y: 50 }).left).toBe(105);
    expect(decoupe(1179, 1592, FORMAT_FOND, { x: 0, y: 50 }).left).toBe(0);
    expect(decoupe(1179, 1592, FORMAT_FOND, { x: 100, y: 50 }).left).toBe(
      1179 - 734,
    );
  });

  it("image en largeur (capture de film 16 : 9) : la hauteur entière, le point choisit la tranche", () => {
    expect(decoupe(1920, 1080, FORMAT_FOND, { x: 75, y: 10 })).toEqual({
      left: 1191,
      top: 0,
      width: 498,
      height: 1080,
    });
  });

  it("image plus haute que le format : toute la largeur, le point choisit la hauteur", () => {
    expect(decoupe(1000, 3000, FORMAT_FOND, { x: 50, y: 0 })).toEqual({
      left: 0,
      top: 0,
      width: 1000,
      height: 2168,
    });
    expect(decoupe(1000, 3000, FORMAT_FOND, { x: 50, y: 100 })).toEqual({
      left: 0,
      top: 832,
      width: 1000,
      height: 2168,
    });
  });

  it("image déjà au bon format : l'image entière", () => {
    expect(decoupe(1179, 2556, FORMAT_FOND, { x: 10, y: 90 })).toEqual({
      left: 0,
      top: 0,
      width: 1179,
      height: 2556,
    });
  });

  it("refuse des dimensions impossibles", () => {
    expect(() => decoupe(0, 100, FORMAT_FOND, centre)).toThrow(
      "Dimensions invalides",
    );
  });
});

describe("agrandissement", () => {
  it("fond d'écran de l'essai : étiré d'environ 1,6 fois", () => {
    const rectangle = decoupe(1179, 1592, FORMAT_FOND, centre);
    expect(agrandissement(rectangle, 1179)).toBeCloseTo(1.606, 3);
  });
});
