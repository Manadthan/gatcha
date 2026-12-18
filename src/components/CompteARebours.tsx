"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { libelleRebours, prochainMinuitDeParis } from "@/lib/tirage/jour";

/**
 * « 5 h 12 » avant minuit, heure de Paris (US-04), mis à jour à chaque changement de minute. À minuit, l'accueil
 * est redemandé au serveur : la nouvelle carte du jour est proposée sans recharger (choix du 18/12). Au retour sur
 * l'onglet (iPhone en veille : minuteurs suspendus), le rebours est recalculé aussitôt.
 */
export function CompteARebours({ initial }: { initial: string }) {
  const router = useRouter();
  const [libelle, setLibelle] = useState(initial);

  useEffect(() => {
    const minuit = prochainMinuitDeParis(new Date()).getTime();
    let minuteur: ReturnType<typeof setTimeout> | undefined;
    const suivant = () => {
      clearTimeout(minuteur);
      const reste = minuit - Date.now();
      if (reste <= 0) {
        router.refresh();
        return;
      }
      setLibelle(libelleRebours(reste));
      // Le libellé change quand le reste passe sous une minute pleine ; 50 ms de marge contre un réveil en avance.
      minuteur = setTimeout(suivant, (reste % 60_000) + 50);
    };
    minuteur = setTimeout(suivant, 0);
    const auRetour = () => {
      if (document.visibilityState === "visible") suivant();
    };
    document.addEventListener("visibilitychange", auRetour);
    return () => {
      clearTimeout(minuteur);
      document.removeEventListener("visibilitychange", auRetour);
    };
  }, [router]);

  return <span suppressHydrationWarning>{libelle}</span>;
}
