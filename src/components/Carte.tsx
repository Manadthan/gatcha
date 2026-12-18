import type { CSSProperties } from "react";

/** Une carte du manifeste (scripts/collections.mjs), telle que l'affiche le recto. */
export type RectoDeCarte = {
  titre: string;
  numero: number;
  carte: { petite: string; grande: string };
};

/**
 * Recto du cadre type (ADR-07) : illustration recadrée (ADR-02), logo de la collection centré en haut, titre,
 * « N° 3 / 4 » et marque dorée. `largeur` en pixels CSS ; l'image de 360 ou 1 080 px est choisie par le navigateur.
 */
export function Carte({
  carte,
  total,
  accent,
  logo,
  largeur,
}: {
  carte: RectoDeCarte;
  total: number;
  accent: string;
  logo: string;
  largeur: number;
}) {
  const style = { "--w": `${largeur}px`, "--accent": accent } as CSSProperties;
  return (
    <div className="carte" style={style}>
      <div className="carte-int carte-recto">
        {/* Images déjà à la bonne taille (scripts/collections.mjs) : pas d'optimisation de Next.js. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="carte-illustration"
          src={carte.carte.petite}
          srcSet={`${carte.carte.petite} 360w, ${carte.carte.grande} 1080w`}
          sizes={`${largeur}px`}
          alt={carte.titre}
          loading="lazy"
          decoding="async"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="carte-logo" src={logo} alt="" />
        <div className="carte-bas">
          <p className="carte-titre">{carte.titre}</p>
          <p className="carte-num">
            N° {carte.numero} / {total}
          </p>
          <p className="carte-marque">GATCHA</p>
        </div>
      </div>
    </div>
  );
}
