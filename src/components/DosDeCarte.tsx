import type { CSSProperties } from "react";

/**
 * Dos de carte (cadre type, ADR-07) : emblème « G » et marque. `accent` = couleur de la collection (étape 3) ;
 * sans accent, le vert des maquettes (connexion). `numero` : carte manquante de « Mes cartes » (US-07), seul
 * renseignement donné sur elle (ADR-02).
 */
export function DosDeCarte({
  largeur,
  accent,
  numero,
}: {
  largeur: number;
  accent?: string;
  numero?: number;
}) {
  const style = {
    "--w": `${largeur}px`,
    ...(accent ? { "--accent": accent } : {}),
  } as CSSProperties;
  return (
    <div className="carte" style={style} aria-hidden="true">
      <div className="carte-int carte-dos">
        {numero !== undefined && (
          <div className="carte-dos-numero">N° {numero}</div>
        )}
        <div className="carte-embleme">G</div>
        <div className="carte-mot">GATCHA</div>
      </div>
    </div>
  );
}
