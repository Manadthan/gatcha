import { MenuCompte } from "@/components/MenuCompte";
import { estProprietaire, pseudoConnecte } from "@/lib/auth/membre";

// Page d'attente de l'étape 1, réservée aux membres depuis l'étape 2 (US-03) : l'accueil avec la carte du jour
// (US-04) la remplace à l'étape 4.
export default async function Accueil() {
  const [pseudo, proprietaire] = await Promise.all([
    pseudoConnecte(),
    estProprietaire(),
  ]);
  return (
    <main className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
      <header className="flex items-center justify-between pr-2.5 pl-[18px]">
        <p className="text-[22px] leading-none font-black tracking-[0.04em] text-or-texte">
          GATCHA
        </p>
        <MenuCompte pseudo={pseudo} proprietaire={proprietaire} />
      </header>
      <div className="flex flex-1 flex-col items-center justify-center px-6">
        <h1 className="font-semibold">
          Les premières cartes arrivent bientôt.
        </h1>
        <p className="mt-3 text-balance text-doux">
          Une carte par jour, un fond d&apos;écran pour toujours.
        </p>
      </div>
      <p className="px-6 text-xs text-doux">
        Projet de fan, non affilié aux ayants droit des œuvres.
      </p>
    </main>
  );
}
