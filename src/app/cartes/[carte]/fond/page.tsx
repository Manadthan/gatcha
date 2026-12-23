import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FondEcran } from "@/components/FondEcran";
import { chargerMesCartes } from "@/lib/cartes/charger";
import { collectionDeLaCarte } from "@/lib/cartes/historique";

export const metadata: Metadata = { title: "Fond d'écran · Gatcha" };

/**
 * Fond d'écran d'une de mes cartes (US-09, maquette 07) : l'illustration seule, recadrée 1179 × 2556, sans cadre ni
 * logo. Une carte qui n'est pas à moi : page introuvable, sans rien d'elle (ADR-02).
 */
export default async function FondDeMaCarte({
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
  const { carte } = trouvee.cartes[trouvee.index]!;

  return (
    <FondEcran
      src={carte.fond}
      titre={carte.titre}
      nomFichier={`gatcha-${carte.id}.jpg`}
      retour={`/cartes/${carte.id}`}
    />
  );
}
