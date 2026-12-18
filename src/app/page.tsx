// Page d'attente de l'étape 1 : l'accueil avec la carte du jour (US-04) la remplace à l'étape 4.
export default function Accueil() {
  return (
    <main className="flex min-h-dvh flex-col px-6 pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
      <div className="flex flex-1 flex-col items-center justify-center">
        <h1 className="text-[34px] leading-none font-black tracking-[0.04em] text-or-texte">
          GATCHA
        </h1>
        <p className="mt-3 text-balance text-doux">
          Une carte par jour, un fond d&apos;écran pour toujours.
        </p>
        <p className="mt-10 font-semibold">
          Les premières cartes arrivent bientôt.
        </p>
      </div>
      <p className="text-xs text-doux">
        Projet de fan, non affilié aux ayants droit des œuvres.
      </p>
    </main>
  );
}
