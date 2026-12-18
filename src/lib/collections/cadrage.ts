// Découpe d'une illustration autour du point de cadrage (docs/avancement/etape-03.md).
// Sans import : lu aussi par le script des images (Node retire les types).

/** Largeur / hauteur de la carte (63 × 88, carte à jouer) et du fond d'écran (1179 × 2556, ADR-02). */
export const FORMAT_CARTE = 63 / 88;
export const FORMAT_FOND = 1179 / 2556;

export type Rectangle = {
  left: number;
  top: number;
  width: number;
  height: number;
};

function borner(valeur: number, min: number, max: number): number {
  return Math.min(Math.max(valeur, min), max);
}

/**
 * Le plus grand rectangle au format `largeurSurHauteur` qui tient dans l'image, centré sur le point de cadrage
 * (en %) et collé au bord quand il dépasserait. En pixels entiers, toujours à l'intérieur de l'image (sharp.extract).
 */
export function decoupe(
  largeur: number,
  hauteur: number,
  largeurSurHauteur: number,
  cadrage: { x: number; y: number },
): Rectangle {
  if (!(largeur > 0 && hauteur > 0 && largeurSurHauteur > 0)) {
    throw new Error(
      `Dimensions invalides : ${largeur} × ${hauteur}, format ${largeurSurHauteur}.`,
    );
  }
  const plusLarge = largeur / hauteur > largeurSurHauteur;
  const width = plusLarge
    ? Math.min(largeur, Math.round(hauteur * largeurSurHauteur))
    : largeur;
  const height = plusLarge
    ? hauteur
    : Math.min(hauteur, Math.round(largeur / largeurSurHauteur));
  const left = borner(
    Math.round((cadrage.x / 100) * largeur - width / 2),
    0,
    largeur - width,
  );
  const top = borner(
    Math.round((cadrage.y / 100) * hauteur - height / 2),
    0,
    hauteur - height,
  );
  return { left, top, width, height };
}

/** Agrandissement subi par la découpe pour atteindre `largeurCible` (> 1 : image étirée, à surveiller sur la planche). */
export function agrandissement(
  rectangle: Rectangle,
  largeurCible: number,
): number {
  return largeurCible / rectangle.width;
}
