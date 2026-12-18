// Format d'une collection (ADR-01, docs/avancement/etape-03.md) : collections/{slug}/collection.json.
// Sans import : lu aussi par les scripts (Node retire les types), d'où une syntaxe TypeScript « effaçable » seulement.

/** Point à garder dans l'illustration, en % de sa largeur (x) et de sa hauteur (y). */
export type Cadrage = { x: number; y: number };

export type CarteDeCollection = {
  numero: number;
  titre: string;
  cadrage: Cadrage;
};

export type Collection = {
  slug: string;
  nom: string;
  oeuvre: string;
  accent: string;
  cartes: CarteDeCollection[];
};

export type Lecture =
  { ok: true; collection: Collection } | { ok: false; erreurs: string[] };

export const CADRAGE_PAR_DEFAUT: Cadrage = { x: 50, y: 50 };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ACCENT = /^#[0-9a-f]{6}$/;
// Longueurs maximales : nom (listes, cartes), œuvre (sous le nom), titre (bas de la carte, deux lignes au plus).
const MAX = { nom: 30, oeuvre: 60, titre: 40, slug: 40 };
const CLES_COLLECTION = ["nom", "oeuvre", "accent", "cartes"];
const CLES_CARTE = ["numero", "titre", "cadrage"];

/** Identifiant d'une carte, jamais renuméroté (ADR-01) : `minish-cap-03`. */
export function idCarte(slug: string, numero: number): string {
  return `${slug}-${String(numero).padStart(2, "0")}`;
}

/** Illustration d'une carte dans le dossier de la collection : `sources/03.jpg`. */
export function fichierSource(numero: number): string {
  return `sources/${String(numero).padStart(2, "0")}.jpg`;
}

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return (
    typeof valeur === "object" && valeur !== null && !Array.isArray(valeur)
  );
}

function texte(valeur: unknown, max: number): string | null {
  if (typeof valeur !== "string") return null;
  const propre = valeur.trim();
  return propre && propre.length <= max ? propre : null;
}

function clesInconnues(
  objet: Record<string, unknown>,
  connues: string[],
): string[] {
  return Object.keys(objet).filter((cle) => !connues.includes(cle));
}

function lireCadrage(valeur: unknown, ou: string, erreurs: string[]): Cadrage {
  if (valeur === undefined) return CADRAGE_PAR_DEFAUT;
  const ok =
    estObjet(valeur) &&
    clesInconnues(valeur, ["x", "y"]).length === 0 &&
    [valeur.x, valeur.y].every(
      (v) => typeof v === "number" && v >= 0 && v <= 100,
    );
  if (!ok) {
    erreurs.push(
      `${ou} : cadrage attendu sous la forme { "x": 0 à 100, "y": 0 à 100 }.`,
    );
    return CADRAGE_PAR_DEFAUT;
  }
  return { x: valeur.x as number, y: valeur.y as number };
}

/**
 * Lit et contrôle le contenu de `collection.json` (US-10) : toutes les erreurs d'un coup, en français, pour les
 * corriger en une fois. Les cartes sont numérotées 1, 2, 3… dans l'ordre (« N° 3 / 24 »), sans trou ni doublon.
 */
export function lireCollection(slug: string, donnees: unknown): Lecture {
  const erreurs: string[] = [];
  if (!SLUG.test(slug) || slug.length > MAX.slug) {
    erreurs.push(
      `${slug} : nom de dossier attendu en minuscules et tirets (minish-cap).`,
    );
  }
  if (!estObjet(donnees)) {
    return {
      ok: false,
      erreurs: [
        ...erreurs,
        `${slug} : collection.json doit contenir un objet.`,
      ],
    };
  }
  for (const cle of clesInconnues(donnees, CLES_COLLECTION)) {
    erreurs.push(`${slug} : champ inconnu « ${cle} ».`);
  }
  const nom = texte(donnees.nom, MAX.nom);
  if (!nom)
    erreurs.push(`${slug} : nom manquant (${MAX.nom} caractères au plus).`);
  const oeuvre = texte(donnees.oeuvre, MAX.oeuvre);
  if (!oeuvre)
    erreurs.push(
      `${slug} : œuvre manquante (${MAX.oeuvre} caractères au plus).`,
    );
  const accent = typeof donnees.accent === "string" ? donnees.accent : "";
  if (!ACCENT.test(accent)) {
    erreurs.push(
      `${slug} : couleur d'accent attendue sous la forme #2f8a3c (minuscules).`,
    );
  }

  const cartes: CarteDeCollection[] = [];
  if (!Array.isArray(donnees.cartes) || donnees.cartes.length === 0) {
    erreurs.push(`${slug} : au moins une carte attendue.`);
  } else {
    const vus = new Set<number>();
    donnees.cartes.forEach((brute: unknown, index: number) => {
      const ou = `${slug} : carte ${index + 1}`;
      if (!estObjet(brute)) {
        erreurs.push(`${ou} : objet attendu.`);
        return;
      }
      for (const cle of clesInconnues(brute, CLES_CARTE)) {
        erreurs.push(`${ou} : champ inconnu « ${cle} ».`);
      }
      const numero = brute.numero;
      if (
        typeof numero !== "number" ||
        !Number.isInteger(numero) ||
        numero < 1 ||
        numero > 99
      ) {
        erreurs.push(`${ou} : numéro entier de 1 à 99 attendu.`);
      } else if (vus.has(numero)) {
        erreurs.push(`${ou} : numéro ${numero} déjà pris par une autre carte.`);
      } else if (numero !== index + 1) {
        erreurs.push(
          `${ou} : numéro ${numero} hors de l'ordre (1, 2, 3… sans trou).`,
        );
      }
      if (typeof numero === "number") vus.add(numero);
      const titre = texte(brute.titre, MAX.titre);
      if (!titre)
        erreurs.push(
          `${ou} : titre manquant (${MAX.titre} caractères au plus).`,
        );
      const cadrage = lireCadrage(brute.cadrage, ou, erreurs);
      cartes.push({ numero: index + 1, titre: titre ?? "", cadrage });
    });
  }

  if (erreurs.length > 0) return { ok: false, erreurs };
  return {
    ok: true,
    collection: { slug, nom: nom!, oeuvre: oeuvre!, accent, cartes },
  };
}
