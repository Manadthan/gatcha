import Link from "next/link";
import type { CSSProperties } from "react";
import { Carte } from "@/components/Carte";
import { DosDeCarte } from "@/components/DosDeCarte";
import type { LigneAccueil } from "@/lib/collections/accueil";

const VIGNETTE = 56;

/**
 * Une collection de l'accueil (US-04, maquettes 01 et 04) : dernière carte obtenue (sinon dos de carte), nom, œuvre,
 * progression à la couleur de la collection, « Nouveau » / « Complète ». Lien vers le tirage seulement si un tirage
 * est possible (carte du jour pas encore tirée, collection non complète : US-05).
 */
export function LigneCollection({
  ligne,
  tirable,
}: {
  ligne: LigneAccueil;
  tirable: boolean;
}) {
  const { collection, obtenues, total, nouveau, complete, vignette } = ligne;
  const contenu = (
    <>
      {vignette ? (
        <Carte
          carte={vignette}
          total={total}
          accent={collection.accent}
          logo={collection.logo}
          largeur={VIGNETTE}
        />
      ) : (
        <DosDeCarte largeur={VIGNETTE} accent={collection.accent} />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="leading-tight font-bold">{collection.nom}</p>
          {nouveau && (
            <span className="shrink-0 rounded-full bg-or px-2.5 py-0.5 text-sm font-bold text-sur-or">
              Nouveau
            </span>
          )}
          {complete && (
            <span className="shrink-0 rounded-full border border-bordure px-2.5 py-0.5 text-sm font-bold text-doux">
              Complète
            </span>
          )}
        </div>
        <p className="mt-0.5 truncate text-sm text-doux">{collection.oeuvre}</p>
        <div className="mt-3 h-1.5 rounded-full bg-bordure" aria-hidden="true">
          <div
            className="h-full rounded-full bg-(--accent)"
            style={{ width: `${(100 * obtenues) / total}%` }}
          />
        </div>
        <p className="mt-1.5 text-sm font-semibold text-doux">
          {obtenues} / {total}
        </p>
      </div>
      {tirable && (
        <span aria-hidden="true" className="text-2xl text-doux">
          ›
        </span>
      )}
    </>
  );
  const classe =
    "flex items-center gap-4 rounded-2xl border border-bordure bg-surface p-3.5";
  const style = { "--accent": collection.accent } as CSSProperties;
  return (
    <li style={style}>
      {tirable ? (
        <Link
          href={`/tirer/${collection.slug}`}
          className={classe}
          aria-label={`Tirer dans ${collection.nom}, ${obtenues} sur ${total}`}
        >
          {contenu}
        </Link>
      ) : (
        <div className={classe}>{contenu}</div>
      )}
    </li>
  );
}
