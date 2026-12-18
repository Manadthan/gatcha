import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { lireCollections, sqlPublication } from "./publier.mjs";

// Collections écrites dans un dossier temporaire : jamais les vraies collections du dépôt.
let racine;
beforeEach(async () => {
  racine = await mkdtemp(join(tmpdir(), "gatcha-publier-"));
});
afterEach(async () => {
  await rm(racine, { recursive: true, force: true });
});

const ecrire = async (slug, contenu) => {
  await mkdir(join(racine, "collections", slug), { recursive: true });
  await writeFile(
    join(racine, "collections", slug, "collection.json"),
    typeof contenu === "string" ? contenu : JSON.stringify(contenu),
  );
};
const collection = (nombre) => ({
  nom: "Minish Cap",
  oeuvre: "Zelda",
  accent: "#2f8a3c",
  cartes: Array.from({ length: nombre }, (_, i) => ({
    numero: i + 1,
    titre: `Carte ${i + 1}`,
  })),
});

describe("lireCollections", () => {
  it("sans dossier collections : rien à publier", async () => {
    expect(await lireCollections(racine)).toEqual([]);
    expect(sqlPublication([])).toBeNull();
  });

  it("lit les collections du dépôt, par slug", async () => {
    await ecrire("zelda", collection(1));
    await ecrire("minish-cap", collection(2));
    const lues = await lireCollections(racine);
    expect(lues.map((c) => c.slug)).toEqual(["minish-cap", "zelda"]);
  });

  it("une collection invalide empêche toute publication", async () => {
    await ecrire("minish-cap", collection(2));
    await ecrire("cassee", "{ pas du json");
    await expect(lireCollections(racine)).rejects.toThrow(
      "cassee : collection.json illisible",
    );
    await ecrire("cassee", { ...collection(1), accent: "vert" });
    await expect(lireCollections(racine)).rejects.toThrow();
  });
});

describe("sqlPublication", () => {
  it("ajoute collections et cartes sans jamais rien remplacer ni supprimer", async () => {
    await ecrire("minish-cap", collection(3));
    const sql = sqlPublication(await lireCollections(racine));
    expect(sql).toContain(
      "insert into gatcha.collections (slug) values\n    ('minish-cap')",
    );
    expect(sql).toContain("('minish-cap-01', 'minish-cap', 1),");
    expect(sql).toContain("('minish-cap-03', 'minish-cap', 3)\n");
    expect(sql.match(/on conflict \(\w+\) do nothing/g)).toHaveLength(2);
    expect(sql).not.toMatch(/\b(delete|update|truncate|do update)\b/i);
  });

  it("échappe les apostrophes", () => {
    const sql = sqlPublication([
      { slug: "l'a", nom: "", oeuvre: "", accent: "", cartes: [] },
    ]);
    expect(sql).toContain("('l''a')");
  });
});
