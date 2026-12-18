import Link from "next/link";
import { redirect } from "next/navigation";
import { Retournement } from "@/components/Retournement";
import { chargerAccueil } from "@/lib/tirage/charger";

/**
 * Tirage dans une collection (US-05, maquette 02). Seul le dos est envoyé : la carte vient de l'action, une fois
 * tirée (ADR-02). Retour à l'accueil si la carte du jour est déjà tirée, ou si la collection est complète, inconnue
 * ou pas encore publiée.
 */
export default async function Tirer({
  params,
}: {
  params: Promise<{ collection: string }>;
}) {
  const { collection: slug } = await params;
  const { lignes, carteDuJour } = await chargerAccueil();
  const ligne = lignes.find((l) => l.collection.slug === slug);
  if (!ligne || ligne.complete || carteDuJour) redirect("/");

  return (
    <main className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <nav className="px-4 py-3">
        <Link href="/" className="font-bold text-or-texte">
          ‹ Accueil
        </Link>
      </nav>
      <Retournement
        slug={slug}
        nom={ligne.collection.nom}
        accent={ligne.collection.accent}
        obtenues={ligne.obtenues}
        total={ligne.total}
      />
    </main>
  );
}
