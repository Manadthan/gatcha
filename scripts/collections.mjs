// Préparation des images des collections (ADR-02, docs/avancement/etape-03.md).
//
//   npm run collections                          fabrique les images manquantes, retire les inutiles, écrit le manifeste
//   npm run collections -- --planche /dossier    en plus, une planche PNG par collection, à montrer avant la PR
//   npm run collections -- --verifier [--base origin/main]   contrôle sans rien écrire (CI)
//
// Lancé par Claude en préparant une collection : les fichiers produits sont ajoutés au dépôt (public/c/).
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";
import {
  agrandissement,
  decoupe,
  FORMAT_CARTE,
  FORMAT_FOND,
} from "../src/lib/collections/cadrage.ts";
import {
  fichierSource,
  idCarte,
  lireCollection,
} from "../src/lib/collections/format.ts";

/** À augmenter quand la fabrication change : tous les noms changent, les images sont refaites. */
export const VERSION = 1;
export const LARGEURS_CARTE = [360, 1080];
export const FOND = { largeur: 1179, hauteur: 2556 };
export const LARGEUR_LOGO = 400;
export const ILLUSTRATION = { min: 1000, max: 2000 };
const DOSSIER_IMAGES = "public/c";
export const MANIFESTE = "src/lib/collections/manifeste.json";

/** Nom introuvable (ADR-02) : empreinte de ce qui fait l'image (source, cadrage, version, sorte). */
export function empreinte(sorte, octets, reglages = {}) {
  return createHash("sha256")
    .update(`${VERSION}|${sorte}|${JSON.stringify(reglages)}|`)
    .update(octets)
    .digest("hex")
    .slice(0, 16);
}

const hauteurCarte = (largeur) => Math.round(largeur / FORMAT_CARTE);

/** Ce que le dépôt doit contenir pour une collection : fichiers attendus (avec leur recette) et manifeste. */
async function planifier(racine, slug, erreurs) {
  const dossier = join(racine, "collections", slug);
  let donnees;
  try {
    donnees = JSON.parse(
      await readFile(join(dossier, "collection.json"), "utf8"),
    );
  } catch (e) {
    erreurs.push(`${slug} : collection.json illisible (${e.message}).`);
    return null;
  }
  const lecture = lireCollection(slug, donnees);
  if (!lecture.ok) {
    erreurs.push(...lecture.erreurs);
    return null;
  }
  const { collection } = lecture;
  const fichiers = [];

  const logo = await readFile(join(dossier, "logo.png")).catch(() => null);
  let adresseLogo = "";
  if (!logo) {
    erreurs.push(`${slug} : logo.png manquant.`);
  } else if ((await sharp(logo).stats()).isOpaque) {
    erreurs.push(
      `${slug} : logo.png sans transparence (fond transparent attendu).`,
    );
  } else {
    const nom = `${empreinte("logo", logo)}.webp`;
    adresseLogo = `/c/${nom}`;
    fichiers.push({
      nom,
      largeur: LARGEUR_LOGO,
      fabriquer: () => fabriquerLogo(logo),
    });
  }

  const cartes = [];
  for (const carte of collection.cartes) {
    const ou = `${slug} : carte ${carte.numero}`;
    const source = await readFile(
      join(dossier, fichierSource(carte.numero)),
    ).catch(() => null);
    if (!source) {
      erreurs.push(`${ou} : ${fichierSource(carte.numero)} manquant.`);
      continue;
    }
    const { width = 0, height = 0 } = await sharp(source).metadata();
    if (width < ILLUSTRATION.min || width > ILLUSTRATION.max) {
      erreurs.push(
        `${ou} : illustration de ${width} px de large (${ILLUSTRATION.min} à ${ILLUSTRATION.max} attendus).`,
      );
      continue;
    }
    const zoneCarte = decoupe(width, height, FORMAT_CARTE, carte.cadrage);
    const zoneFond = decoupe(width, height, FORMAT_FOND, carte.cadrage);
    const nomCarte = empreinte("carte", source, carte.cadrage);
    const nomFond = `${empreinte("fond", source, carte.cadrage)}.jpg`;
    for (const largeur of LARGEURS_CARTE) {
      fichiers.push({
        nom: `${nomCarte}-${largeur}.webp`,
        largeur,
        hauteur: hauteurCarte(largeur),
        fabriquer: () => fabriquerCarte(source, zoneCarte, largeur),
      });
    }
    fichiers.push({
      nom: nomFond,
      largeur: FOND.largeur,
      hauteur: FOND.hauteur,
      fabriquer: () => fabriquerFond(source, zoneFond),
    });
    cartes.push({
      id: idCarte(slug, carte.numero),
      numero: carte.numero,
      titre: carte.titre,
      carte: {
        petite: `/c/${nomCarte}-360.webp`,
        grande: `/c/${nomCarte}-1080.webp`,
      },
      fond: `/c/${nomFond}`,
      agrandissementFond:
        Math.round(agrandissement(zoneFond, FOND.largeur) * 100) / 100,
      source,
    });
  }

  const manifeste = {
    slug,
    nom: collection.nom,
    oeuvre: collection.oeuvre,
    accent: collection.accent,
    logo: adresseLogo,
    cartes: cartes.map(({ id, numero, titre, carte, fond }) => ({
      id,
      numero,
      titre,
      carte,
      fond,
    })),
  };
  return { manifeste, fichiers, cartes };
}

function fabriquerCarte(source, zone, largeur) {
  return sharp(source)
    .extract(zone)
    .resize(largeur, hauteurCarte(largeur), { fit: "cover" })
    .webp({ quality: 82 })
    .toBuffer();
}

function fabriquerFond(source, zone) {
  return sharp(source)
    .extract(zone)
    .resize(FOND.largeur, FOND.hauteur, { fit: "cover", kernel: "lanczos3" })
    .jpeg({ quality: 90 })
    .toBuffer();
}

function fabriquerLogo(logo) {
  return sharp(logo)
    .resize({ width: LARGEUR_LOGO, withoutEnlargement: true })
    .webp({ quality: 90, alphaQuality: 100 })
    .toBuffer();
}

/** Numéros publiés sur la base (main) absents maintenant : une carte n'est jamais retirée ni renumérotée (US-10). */
export function cartesRetirees(avant, apres) {
  return Object.entries(avant).flatMap(([slug, nombre]) => {
    const maintenant = apres[slug] ?? 0;
    return maintenant >= nombre
      ? []
      : [
          maintenant === 0
            ? `${slug} : collection retirée, alors que ${nombre} cartes existent sur la branche de base.`
            : `${slug} : ${nombre - maintenant} carte(s) retirée(s) (${nombre} sur la branche de base, ${maintenant} ici).`,
        ];
  });
}

function nombresSurBase(racine, base) {
  const git = (...args) =>
    execFileSync("git", args, { cwd: racine, encoding: "utf8" });
  const nombres = {};
  for (const ligne of git(
    "ls-tree",
    "--name-only",
    `${base}:collections`,
  ).split("\n")) {
    if (!ligne) continue;
    try {
      const json = JSON.parse(
        git("show", `${base}:collections/${ligne}/collection.json`),
      );
      nombres[ligne] = Array.isArray(json.cartes) ? json.cartes.length : 0;
    } catch {
      // Dossier sans collection.json valide sur la base : rien à protéger.
    }
  }
  return nombres;
}

async function lireBase(racine, base) {
  try {
    return nombresSurBase(racine, base);
  } catch {
    // Pas de dossier collections/ sur la base (avant la première collection).
    return {};
  }
}

/**
 * Prépare (ou vérifie, `ecrire: false`) toutes les collections de `racine`. Renvoie les erreurs, ce qui a été écrit
 * ou retiré, et les collections lues (pour la planche).
 */
export async function preparer({
  racine = process.cwd(),
  ecrire = true,
  base = null,
} = {}) {
  const erreurs = [];
  const dossierCollections = join(racine, "collections");
  const slugs = existsSync(dossierCollections)
    ? (await readdir(dossierCollections, { withFileTypes: true }))
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
    : [];

  const plans = [];
  for (const slug of slugs) {
    const plan = await planifier(racine, slug, erreurs);
    if (plan) plans.push(plan);
  }
  if (base) {
    const nombres = Object.fromEntries(
      plans.map((p) => [p.manifeste.slug, p.manifeste.cartes.length]),
    );
    erreurs.push(...cartesRetirees(await lireBase(racine, base), nombres));
  }

  const dossierImages = join(racine, DOSSIER_IMAGES);
  const attendus = plans.flatMap((p) => p.fichiers);
  const presents = existsSync(dossierImages)
    ? await readdir(dossierImages)
    : [];
  const enTrop = presents.filter((nom) => !attendus.some((f) => f.nom === nom));
  const contenuManifeste = `${JSON.stringify({ version: VERSION, collections: plans.map((p) => p.manifeste) }, null, 2)}\n`;
  const cheminManifeste = join(racine, MANIFESTE);
  const ecrits = [];

  if (!ecrire) {
    for (const fichier of attendus) {
      const chemin = join(dossierImages, fichier.nom);
      if (!existsSync(chemin)) {
        erreurs.push(
          `${DOSSIER_IMAGES}/${fichier.nom} manquant : lancer npm run collections.`,
        );
        continue;
      }
      const { width, height } = await sharp(chemin).metadata();
      if (
        width !== fichier.largeur ||
        (fichier.hauteur && height !== fichier.hauteur)
      ) {
        erreurs.push(
          `${DOSSIER_IMAGES}/${fichier.nom} : ${width} × ${height}, dimensions inattendues.`,
        );
      }
    }
    for (const nom of enTrop)
      erreurs.push(
        `${DOSSIER_IMAGES}/${nom} : fichier en trop (npm run collections le retire).`,
      );
    const actuel = existsSync(cheminManifeste)
      ? await readFile(cheminManifeste, "utf8")
      : "";
    if (actuel !== contenuManifeste)
      erreurs.push(`${MANIFESTE} pas à jour : lancer npm run collections.`);
    return { erreurs, ecrits, retires: [], plans };
  }

  // Écriture : seulement si tout est valide, pour ne jamais laisser un dépôt à moitié préparé.
  if (erreurs.length > 0) return { erreurs, ecrits, retires: [], plans };
  await mkdir(dossierImages, { recursive: true });
  for (const fichier of attendus) {
    const chemin = join(dossierImages, fichier.nom);
    if (existsSync(chemin)) continue;
    await writeFile(chemin, await fichier.fabriquer());
    ecrits.push(fichier.nom);
  }
  for (const nom of enTrop) await rm(join(dossierImages, nom));
  await mkdir(dirname(cheminManifeste), { recursive: true });
  await writeFile(cheminManifeste, contenuManifeste);
  return { erreurs, ecrits, retires: enTrop, plans };
}

/** Planche à montrer avant la PR (US-10) : chaque carte découpée, son fond d'écran, son numéro, son titre. */
export async function planche(plan, dossierImages) {
  const tuile = { largeur: 628, hauteur: 560 };
  const parLigne = 2;
  const lignes = Math.ceil(plan.cartes.length / parLigne);
  const echapper = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const calques = [];
  for (const [i, carte] of plan.cartes.entries()) {
    const x = (i % parLigne) * tuile.largeur + 12;
    const y = Math.floor(i / parLigne) * tuile.hauteur + 12;
    const image = (adresse, hauteur) =>
      sharp(join(dossierImages, adresse.replace("/c/", "")))
        .resize({ height: hauteur })
        .toBuffer();
    calques.push({
      input: await image(carte.carte.petite, 503),
      left: x,
      top: y,
    });
    calques.push({
      input: await image(carte.fond, 503),
      left: x + 372,
      top: y,
    });
    const legende = `N° ${carte.numero} — ${echapper(carte.titre)} — fond × ${String(carte.agrandissementFond).replace(".", ",")}`;
    calques.push({
      input: Buffer.from(
        `<svg width="590" height="36"><text x="0" y="24" font-family="sans-serif" font-size="20" fill="#f3f1ea">${legende}</text></svg>`,
      ),
      left: x,
      top: y + 512,
    });
  }
  return sharp({
    create: {
      width: tuile.largeur * parLigne + 12,
      height: tuile.hauteur * lignes + 12,
      channels: 3,
      background: "#0e1116",
    },
  })
    .composite(calques)
    .png()
    .toBuffer();
}

async function principal() {
  const args = process.argv.slice(2);
  const valeur = (option) => {
    const i = args.indexOf(option);
    return i >= 0 ? args[i + 1] : null;
  };
  const verifier = args.includes("--verifier");
  const { erreurs, ecrits, retires, plans } = await preparer({
    ecrire: !verifier,
    base: valeur("--base"),
  });
  if (erreurs.length > 0) {
    for (const erreur of erreurs) console.error(`✗ ${erreur}`);
    process.exit(1);
  }
  for (const plan of plans) {
    const facteurs = plan.cartes.map((c) => c.agrandissementFond);
    console.log(
      `${plan.manifeste.slug} : ${plan.cartes.length} cartes, fonds d'écran agrandis × ${Math.min(...facteurs)} à × ${Math.max(...facteurs)}`,
    );
  }
  if (verifier) {
    console.log(`Collections conformes (${plans.length}).`);
    return;
  }
  console.log(
    `${ecrits.length} fichier(s) écrit(s), ${retires.length} retiré(s) ; manifeste à jour.`,
  );
  const dossierPlanche = valeur("--planche");
  if (dossierPlanche) {
    await mkdir(dossierPlanche, { recursive: true });
    for (const plan of plans) {
      const chemin = join(dossierPlanche, `${plan.manifeste.slug}.png`);
      await writeFile(chemin, await planche(plan, DOSSIER_IMAGES));
      console.log(`Planche : ${chemin}`);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  principal().catch((erreur) => {
    console.error(erreur);
    process.exit(1);
  });
}
