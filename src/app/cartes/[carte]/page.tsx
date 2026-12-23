import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CarteEnGrand } from "@/components/CarteEnGrand";
import { chargerMesCartes } from "@/lib/cartes/charger";
import { collectionDeLaCarte, dateDuTirage } from "@/lib/cartes/historique";

export const metadata: Metadata = { title: "Ma carte · Gatcha" };

/**
 * Carte en grand (US-08, maquette 06) : une de mes cartes, et on glisse vers mes autres cartes de la collection.
 * Une carte qui n'est pas à moi (manquante, d'un autre, inconnue) : page introuvable, sans rien d'elle (ADR-02).
 */
export default async function MaCarte({
  params,
}: {
  params: Promise<{ carte: string }>;
}) {
  const [{ carte: id }, { parCollection }] = await Promise.all([
    params,
    chargerMesCartes(),
  ]);
  const trouvee = collectionDeLaCarte(parCollection, id);
  if (!trouvee) notFound();
  const { collection, total, cartes, index } = trouvee;
  const maintenant = new Date();

  return (
    <main className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Link
        href="/cartes"
        className="self-start px-4 py-2 font-semibold text-or-texte"
      >
        ‹ Mes cartes
      </Link>
      <CarteEnGrand
        collection={{
          nom: collection.nom,
          accent: collection.accent,
          logo: collection.logo,
        }}
        total={total}
        cartes={cartes.map(({ carte, tireLe }) => ({
          id: carte.id,
          titre: carte.titre,
          numero: carte.numero,
          carte: carte.carte,
          date: dateDuTirage(tireLe, maintenant),
        }))}
        depart={index}
      />
    </main>
  );
}
