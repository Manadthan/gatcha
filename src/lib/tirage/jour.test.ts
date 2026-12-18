import { describe, expect, it } from "vitest";
import { jourDeParis, libelleRebours, prochainMinuitDeParis } from "./jour";

const a = (iso: string) => new Date(iso);

describe("jourDeParis", () => {
  it("l'hiver : Paris a une heure d'avance sur UTC", () => {
    expect(jourDeParis(a("2026-12-18T22:59:59Z"))).toBe("2026-12-18");
    expect(jourDeParis(a("2026-12-18T23:00:00Z"))).toBe("2026-12-19");
  });

  it("l'été : deux heures d'avance", () => {
    expect(jourDeParis(a("2026-06-30T21:59:59Z"))).toBe("2026-06-30");
    expect(jourDeParis(a("2026-06-30T22:00:00Z"))).toBe("2026-07-01");
  });

  it("changement d'année", () => {
    expect(jourDeParis(a("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });
});

describe("prochainMinuitDeParis", () => {
  it("l'hiver : minuit de Paris = 23 h UTC", () => {
    expect(prochainMinuitDeParis(a("2026-12-18T12:00:00Z")).toISOString()).toBe(
      "2026-12-18T23:00:00.000Z",
    );
  });

  it("l'été : minuit de Paris = 22 h UTC", () => {
    expect(prochainMinuitDeParis(a("2026-07-01T10:00:00Z")).toISOString()).toBe(
      "2026-07-01T22:00:00.000Z",
    );
  });

  it("à minuit pile, le minuit suivant", () => {
    expect(prochainMinuitDeParis(a("2026-12-18T23:00:00Z")).toISOString()).toBe(
      "2026-12-19T23:00:00.000Z",
    );
  });

  it("passage à l'heure d'été (29/03/2026) : le dimanche dure 23 h", () => {
    expect(prochainMinuitDeParis(a("2026-03-28T12:00:00Z")).toISOString()).toBe(
      "2026-03-28T23:00:00.000Z",
    );
    expect(prochainMinuitDeParis(a("2026-03-29T10:00:00Z")).toISOString()).toBe(
      "2026-03-29T22:00:00.000Z",
    );
  });

  it("passage à l'heure d'hiver (25/10/2026) : le dimanche dure 25 h", () => {
    expect(prochainMinuitDeParis(a("2026-10-24T12:00:00Z")).toISOString()).toBe(
      "2026-10-24T22:00:00.000Z",
    );
    expect(prochainMinuitDeParis(a("2026-10-25T10:00:00Z")).toISOString()).toBe(
      "2026-10-25T23:00:00.000Z",
    );
  });

  it("toujours dans les 25 heures, et le jour de Paris change à cet instant", () => {
    for (let h = 0; h < 24 * 400; h += 7) {
      const instant = new Date(Date.UTC(2026, 0, 1) + h * 3_600_000);
      const minuit = prochainMinuitDeParis(instant);
      const ecart = minuit.getTime() - instant.getTime();
      expect(ecart).toBeGreaterThan(0);
      expect(ecart).toBeLessThanOrEqual(25 * 3_600_000);
      expect(jourDeParis(new Date(minuit.getTime() - 1))).toBe(
        jourDeParis(instant),
      );
      expect(jourDeParis(minuit)).not.toBe(jourDeParis(instant));
    }
  });
});

describe("libelleRebours", () => {
  it("heures et minutes, comme la maquette 04", () => {
    expect(libelleRebours((5 * 60 + 12) * 60_000)).toBe("5 h 12");
    expect(libelleRebours((5 * 60 + 5) * 60_000)).toBe("5 h 05");
    expect(libelleRebours(60 * 60_000)).toBe("1 h 00");
  });

  it("moins d'une heure : en minutes, arrondi au-dessus, jamais 0", () => {
    expect(libelleRebours(12 * 60_000)).toBe("12 min");
    expect(libelleRebours(11 * 60_000 + 1)).toBe("12 min");
    expect(libelleRebours(1)).toBe("1 min");
    expect(libelleRebours(0)).toBe("1 min");
  });
});
