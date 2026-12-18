import type { CSSProperties } from "react";

/**
 * Dos de carte (cadre type, ADR-07) : emblème « G » et marque. `accent` = couleur de la collection (étape 3) ;
 * sans accent, le vert des maquettes (connexion).
 */
export function DosDeCarte({
  largeur,
  accent,
}: {
  largeur: number;
  accent?: string;
}) {
  const style = {
    "--w": `${largeur}px`,
    ...(accent ? { "--accent": accent } : {}),
  } as CSSProperties;
  return (
    <div className="carte" style={style} aria-hidden="true">
      <div className="carte-int carte-dos">
        <div className="carte-embleme">G</div>
        <div className="carte-mot">GATCHA</div>
      </div>
    </div>
  );
}
