import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  cartesRetirees,
  MANIFESTE,
  planche,
  preparer,
} from "./collections.mjs";

// Collection fabriquée dans un dossier temporaire : jamais les vraies collections du dépôt.
let racine;

// Une couleur par carte : deux illustrations identiques partageraient les mêmes fichiers (même empreinte).
const illustration = (largeur, hauteur, numero) =>
  sharp({
    create: {
      width: largeur,
      height: hauteur,
      channels: 3,
      background: { r: 40 * numero, g: 154, b: 72 },
    },
  })
    .jpeg()
    .toBuffer();

const logo = (alpha) =>
  sharp({
    create: {
      width: 500,
      height: 280,
      channels: 4,
      background: { r: 233, g: 194, b: 90, alpha },
    },
  })
    .png()
    .toBuffer();

async function collection(
  slug,
  { cartes = 2, largeur = 1179, opaque = false } = {},
) {
  const dossier = join(racine, "collections", slug);
  await mkdir(join(dossier, "sources"), { recursive: true });
  await writeFile(
    join(dossier, "collection.json"),
    JSON.stringify({
      nom: "Essai",
      oeuvre: "Œuvre d'essai",
      accent: "#2f8a3c",
      cartes: Array.from({ length: cartes }, (_, i) => ({
        numero: i + 1,
        titre: `Carte ${i + 1}`,
      })),
    }),
  );
  await writeFile(join(dossier, "logo.png"), await logo(opaque ? 1 : 0.5));
  for (let i = 1; i <= cartes; i++) {
    await writeFile(
      join(dossier, "sources", `0${i}.jpg`),
      await illustration(largeur, 1592, i),
    );
  }
}

beforeEach(async () => {
  racine = await mkdtemp(join(tmpdir(), "gatcha-collections-"));
});
afterEach(async () => {
  await rm(racine, { recursive: true, force: true });
});

describe("preparer (ADR-02)", () => {
  it("fabrique cartes, fonds d'écran et logo aux bonnes dimensions, sous des noms d'empreinte", async () => {
    await collection("essai");
    const { erreurs, ecrits } = await preparer({ racine });
    expect(erreurs).toEqual([]);
    // 2 cartes × (carte 360 + carte 1080 + fond) + logo.
    expect(ecrits).toHaveLength(7);
    for (const nom of ecrits)
      expect(nom).toMatch(/^[0-9a-f]{16}(-360|-1080)?\.(webp|jpg)$/);

    const manifeste = JSON.parse(
      await readFile(join(racine, MANIFESTE), "utf8"),
    );
    const [carte] = manifeste.collections[0].cartes;
    expect(carte).toMatchObject({
      id: "essai-01",
      numero: 1,
      titre: "Carte 1",
    });
    const dimensions = async (adresse) => {
      const { width, height } = await sharp(
        join(racine, "public", adresse),
      ).metadata();
      return [width, height];
    };
    expect(await dimensions(carte.carte.petite)).toEqual([360, 503]);
    expect(await dimensions(carte.carte.grande)).toEqual([1080, 1509]);
    expect(await dimensions(carte.fond)).toEqual([1179, 2556]);
    expect(await dimensions(manifeste.collections[0].logo)).toEqual([400, 224]);

    // Relancé sans changement : rien à refaire, et la vérification de la CI passe.
    expect((await preparer({ racine })).ecrits).toEqual([]);
    expect((await preparer({ racine, ecrire: false })).erreurs).toEqual([]);
  });

  it("refuse une illustration trop petite et un logo sans transparence (US-10), sans rien écrire", async () => {
    await collection("essai", { largeur: 900, opaque: true });
    const { erreurs, ecrits } = await preparer({ racine });
    expect(erreurs).toEqual([
      "essai : logo.png sans transparence (fond transparent attendu).",
      "essai : carte 1 : illustration de 900 px de large (1000 à 2000 attendus).",
      "essai : carte 2 : illustration de 900 px de large (1000 à 2000 attendus).",
    ]);
    expect(ecrits).toEqual([]);
  });

  it("retire les images devenues inutiles ; la vérification les signale", async () => {
    await collection("essai");
    await preparer({ racine });
    await writeFile(join(racine, "public/c/0000000000000000.jpg"), "ancien");
    expect((await preparer({ racine, ecrire: false })).erreurs).toEqual([
      "public/c/0000000000000000.jpg : fichier en trop (npm run collections le retire).",
    ]);
    const { retires } = await preparer({ racine });
    expect(retires).toEqual(["0000000000000000.jpg"]);
  });

  it("vérification : image manquante ou manifeste pas à jour", async () => {
    await collection("essai");
    const { ecrits } = await preparer({ racine });
    await rm(join(racine, "public/c", ecrits[0]));
    await writeFile(join(racine, MANIFESTE), "{}\n");
    expect((await preparer({ racine, ecrire: false })).erreurs).toEqual([
      `public/c/${ecrits[0]} manquant : lancer npm run collections.`,
      `${MANIFESTE} pas à jour : lancer npm run collections.`,
    ]);
  });

  it("sans collection : manifeste vide", async () => {
    expect((await preparer({ racine })).erreurs).toEqual([]);
    expect(JSON.parse(await readFile(join(racine, MANIFESTE), "utf8"))).toEqual(
      { version: 1, collections: [] },
    );
  });

  it("fabrique la planche : une tuile par carte", async () => {
    await collection("essai", { cartes: 3 });
    const { plans } = await preparer({ racine });
    const { width, height } = await sharp(
      await planche(plans[0], join(racine, "public/c")),
    ).metadata();
    expect([width, height]).toEqual([1268, 1132]);
    expect(await readdir(join(racine, "public/c"))).toHaveLength(10);
  });
});

describe("--base : comparaison avec la branche de base (git)", () => {
  it("refuse une carte retirée par rapport au dernier commit", async () => {
    const git = (...args) =>
      execFileSync(
        "git",
        ["-c", "user.name=essai", "-c", "user.email=essai@exemple.fr", ...args],
        {
          cwd: racine,
        },
      );
    await collection("essai", { cartes: 2 });
    git("init", "-q");
    git("add", ".");
    git("commit", "-q", "-m", "essai");
    await collection("essai", { cartes: 1 });
    const { erreurs } = await preparer({ racine, ecrire: false, base: "HEAD" });
    expect(erreurs).toContain(
      "essai : 1 carte(s) retirée(s) (2 sur la branche de base, 1 ici).",
    );
  });
});

describe("cartesRetirees (US-10 : jamais retirée ni renumérotée)", () => {
  it("accepte des cartes ajoutées et une nouvelle collection", () => {
    expect(
      cartesRetirees({ "minish-cap": 4 }, { "minish-cap": 6, bebop: 3 }),
    ).toEqual([]);
  });

  it("refuse une carte ou une collection retirée", () => {
    expect(
      cartesRetirees({ "minish-cap": 4, bebop: 3 }, { "minish-cap": 3 }),
    ).toEqual([
      "minish-cap : 1 carte(s) retirée(s) (4 sur la branche de base, 3 ici).",
      "bebop : collection retirée, alors que 3 cartes existent sur la branche de base.",
    ]);
  });
});
