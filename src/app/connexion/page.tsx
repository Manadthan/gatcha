import type { Metadata } from "next";
import { DosDeCarte } from "@/components/DosDeCarte";
import { FormulaireConnexion } from "@/components/FormulaireConnexion";
import { adresseDeRetour, MESSAGE_ACCES_REFUSE } from "@/lib/auth/acces";

export const metadata: Metadata = { title: "Connexion · Gatcha" };

// Maquette 09 (US-03). `suite` : page demandée avant la connexion ; `acces=refuse` : compte d'un autre site.
export default async function Connexion({
  searchParams,
}: {
  searchParams: Promise<{ suite?: string; acces?: string }>;
}) {
  const { suite, acces } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col px-[22px] pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
      <div className="flex flex-1 flex-col items-center justify-center py-8">
        <div className="mb-[22px]">
          <DosDeCarte largeur={120} />
        </div>
        <h1 className="mb-1.5 text-[34px] leading-none font-black tracking-[0.04em] text-or-texte">
          GATCHA
        </h1>
        <p className="mb-7 text-sm text-balance text-doux">
          Une carte par jour, un fond d&apos;écran pour toujours.
        </p>
        <FormulaireConnexion
          suite={adresseDeRetour(suite)}
          erreurInitiale={acces === "refuse" ? MESSAGE_ACCES_REFUSE : null}
        />
      </div>
      <p className="text-xs text-doux">
        Projet de fan, non affilié aux ayants droit des œuvres.
      </p>
    </main>
  );
}
