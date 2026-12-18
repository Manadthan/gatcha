import { describe, expect, it } from "vitest";
import robots from "./robots";

describe("robots.txt", () => {
  it("ferme tout le site à tous les robots (DESIGN §7)", () => {
    expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
  });
});
