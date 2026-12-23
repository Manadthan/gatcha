"use client";

import Link from "next/link";
import { useState } from "react";
import {
  tirerCarte,
  type CarteRevelee,
  type ResultatTirage,
} from "@/app/actions/tirage";
import { Carte, type RectoDeCarte } from "@/components/Carte";
import { DosDeCarte } from "@/components/DosDeCarte";

const LARGEUR = 270;
/** Durée du retournement : la transition de .retournement-int (globals.css). */
const RETOURNEMENT_MS = 1400;

const attendre = (ms: number) =>
  new Promise<void>((fin) => setTimeout(fin, ms));

/** Charge l'image de la carte avant de la retourner (2 s au plus : sinon, la carte se retourne quand même). */
function precharger(carte: RectoDeCarte) {
  const image = new Image();
  image.sizes = `${LARGEUR}px`;
  image.srcset = `${carte.carte.petite} 360w, ${carte.carte.grande} 1080w`;
  image.src = carte.carte.petite;
  return Promise.race([image.decode().catch(() => {}), attendre(2000)]);
}

type Etat = "pret" | "en-cours" | "revelee" | "erreur";

/**
 * Tirage (US-05, US-06, maquettes 02 et 03) : le dos à la couleur de la collection et « Tirer » ; la carte est
 * tirée et enregistrée par le serveur dès l'appui, puis le dos se retourne (≈ 2 s). « Réduire les animations » :
 * carte affichée directement.
 */
export function Retournement({
  slug,
  nom,
  accent,
  obtenues,
  total,
}: {
  slug: string;
  nom: string;
  accent: string;
  obtenues: number;
  total: number;
}) {
  const [etat, setEtat] = useState<Etat>("pret");
  const [revelee, setRevelee] = useState<CarteRevelee | null>(null);
  const [retournee, setRetournee] = useState(false);
  const [erreur, setErreur] = useState("");

  async function tirer() {
    if (etat !== "pret") return;
    setEtat("en-cours");
    const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let resultat: ResultatTirage;
    try {
      [resultat] = await Promise.all([
        tirerCarte(slug),
        attendre(reduit ? 0 : 500),
      ]);
    } catch {
      resultat = {
        ok: false,
        erreur: "Le tirage n'a pas marché. Réessaie dans un instant.",
      };
    }
    if (!resultat.ok) {
      setErreur(resultat.erreur);
      setEtat("erreur");
      return;
    }
    await precharger(resultat.revelee.carte);
    setRevelee(resultat.revelee);
    if (reduit) {
      setRetournee(true);
      setEtat("revelee");
      return;
    }
    // Le recto doit être dessiné avant de lancer la transition.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setRetournee(true)),
    );
    await attendre(RETOURNEMENT_MS);
    setEtat("revelee");
  }

  const affichee = revelee?.collection ?? { nom, accent };
  const progression = revelee
    ? `${revelee.obtenues} / ${revelee.total}`
    : `${obtenues} / ${total}`;
  const titre = {
    pret: "Ta carte t'attend",
    "en-cours": "La carte se retourne…",
    revelee: revelee?.nouvelle ? "Nouvelle carte !" : "Ta carte du jour",
    erreur: "Pas de carte cette fois",
  }[etat];

  return (
    <div className="flex flex-1 flex-col items-center px-4 text-center">
      <div aria-live="polite">
        <p className="text-doux">
          {affichee.nom} · {progression}
        </p>
        <h1
          className={`mt-1 text-[28px] leading-tight font-black ${etat === "revelee" ? "text-or-texte" : ""}`}
        >
          {titre}
        </h1>
      </div>

      <div className="retournement mt-5">
        <div className={`retournement-int${retournee ? " retournee" : ""}`}>
          <div className="retournement-face">
            <DosDeCarte largeur={LARGEUR} accent={affichee.accent} />
          </div>
          {revelee && (
            <div
              className="retournement-face retournement-recto"
              aria-hidden={!retournee}
            >
              <Carte
                carte={revelee.carte}
                total={revelee.total}
                accent={revelee.collection.accent}
                logo={revelee.collection.logo}
                largeur={LARGEUR}
              />
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 w-full">
        {etat === "pret" && (
          <button
            type="button"
            onClick={tirer}
            className="w-full rounded-2xl bg-or py-3.5 text-lg font-bold text-sur-or"
          >
            Tirer
          </button>
        )}
        {etat === "en-cours" && (
          <p className="text-doux">
            Elle est déjà à toi, même si tu fermes la page.
          </p>
        )}
        {etat === "erreur" && (
          <p role="alert" className="mb-4 text-erreur">
            {erreur}
          </p>
        )}
        {etat === "revelee" && revelee && (
          <div className="flex flex-col gap-3">
            <Link
              href={`/cartes/${revelee.id}/fond`}
              className="block w-full rounded-2xl bg-or py-3.5 text-lg font-bold text-sur-or"
            >
              Voir en fond d&apos;écran
            </Link>
            <Link
              href="/cartes"
              className="block w-full rounded-2xl border border-bordure py-3.5 text-lg font-bold"
            >
              Mon historique
            </Link>
          </div>
        )}
        {etat === "erreur" && (
          <Link
            href="/"
            className="block w-full rounded-2xl bg-or py-3.5 text-lg font-bold text-sur-or"
          >
            Retour à l&apos;accueil
          </Link>
        )}
      </div>
    </div>
  );
}
