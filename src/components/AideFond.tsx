/**
 * Aide en 3 étapes (US-09, maquette 08) : de Photos à « Utiliser comme fond d'écran ». Panneau en bas, sur
 * l'image assombrie ; « Compris » la ferme.
 */
export function AideFond({
  titre,
  fermer,
}: {
  titre: string;
  fermer: () => void;
}) {
  const etapes = [
    <>
      Ouvre <strong>Photos</strong> et touche l&apos;image
    </>,
    <>
      Touche <strong>Partager</strong> ↑
    </>,
    <>
      Choisis <strong>Utiliser comme fond d&apos;écran</strong>
    </>,
  ];
  return (
    <div className="plein-ecran-voile absolute inset-0 flex items-end">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="aide-fond-titre"
        className="w-full rounded-t-3xl bg-surface px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-texte"
      >
        <h2 id="aide-fond-titre" className="text-xl font-black">
          {titre}
        </h2>
        <ol className="mt-4 flex flex-col gap-3">
          {etapes.map((etape, i) => (
            <li key={i} className="flex items-center gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-or text-sm font-bold text-sur-or">
                {i + 1}
              </span>
              <span>{etape}</span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={fermer}
          className="mt-5 h-12 w-full rounded-full bg-or font-bold text-sur-or"
        >
          Compris
        </button>
        <p className="mt-2 text-center text-xs text-doux">
          Montrée la première fois, puis par le bouton « ? »
        </p>
      </div>
    </div>
  );
}
