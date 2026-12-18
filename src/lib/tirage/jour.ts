// Jour de tirage (SPEC §3) : la date du calendrier à Paris ; une nouvelle carte à minuit, heure de Paris (US-04).
// La base calcule le même jour pour tirer() (ADR-04) ; ici, l'affichage : carte du jour et compte à rebours.

const PARIS = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function heureDeParis(instant: Date) {
  const parties = Object.fromEntries(
    PARIS.formatToParts(instant).map((p) => [p.type, p.value]),
  );
  return {
    annee: Number(parties.year),
    mois: Number(parties.month),
    jour: Number(parties.day),
    heure: Number(parties.hour),
    minute: Number(parties.minute),
    seconde: Number(parties.second),
  };
}

/** « 2026-12-19 » : la date à Paris de cet instant (même format que la colonne `jour` de tirages). */
export function jourDeParis(instant: Date): string {
  const { annee, mois, jour } = heureDeParis(instant);
  return `${annee}-${String(mois).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
}

/** Décalage de Paris sur UTC à cet instant, en millisecondes (1 h l'hiver, 2 h l'été). */
function decalageDeParis(instant: Date): number {
  const p = heureDeParis(instant);
  const commeUtc = Date.UTC(
    p.annee,
    p.mois - 1,
    p.jour,
    p.heure,
    p.minute,
    p.seconde,
  );
  return commeUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/**
 * Prochain minuit de Paris après cet instant. Les changements d'heure ont lieu la nuit, à 2 h ou 3 h, jamais à
 * minuit : le décalage pris à minuit même est le bon.
 */
export function prochainMinuitDeParis(instant: Date): Date {
  const { annee, mois, jour } = heureDeParis(instant);
  const minuitCommeUtc = Date.UTC(annee, mois - 1, jour + 1);
  const approche = new Date(minuitCommeUtc - decalageDeParis(instant));
  return new Date(minuitCommeUtc - decalageDeParis(approche));
}

/** « 5 h 12 », « 5 h 05 », « 12 min » ; arrondi à la minute supérieure (jamais « 0 min » avant minuit). */
export function libelleRebours(millisecondes: number): string {
  const minutes = Math.max(1, Math.ceil(millisecondes / 60_000));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}
