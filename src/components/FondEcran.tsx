"use client";

import Link from "next/link";
import { useState } from "react";
import { AideFond } from "@/components/AideFond";
import { EnregistrerFond } from "@/components/EnregistrerFond";
import { aideDejaVue, marquerAideVue } from "@/lib/fond/aide";

// localStorage peut lui-même refuser d'être lu (Safari, navigation privée) : jamais d'erreur ici.
function stockage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Fond d'écran plein écran (US-09, maquettes 07 et 08) : toucher l'image masque ou montre les boutons ; après un
 * premier enregistrement, l'aide en 3 étapes ; « ? » la rouvre.
 */
export function FondEcran({
  src,
  titre,
  nomFichier,
  retour,
}: {
  src: string;
  titre: string;
  nomFichier: string;
  retour: string;
}) {
  const [boutons, setBoutons] = useState(true);
  const [aide, setAide] = useState<string | null>(null);

  const apresPartage = () => {
    if (!aideDejaVue(stockage())) setAide("Image enregistrée dans Photos");
  };
  const fermerAide = () => {
    marquerAideVue(stockage());
    setAide(null);
  };

  return (
    <main className="plein-ecran">
      {/* Fond d'écran 1179 × 2556 déjà préparé (ADR-02) : l'appui long doit enregistrer l'image exacte. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={titre}
        onClick={() => setBoutons((v) => !v)}
        className="size-full object-cover"
      />
      <div hidden={!boutons}>
        <div className="absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] flex justify-between">
          <Link href={retour} className="plein-ecran-pastille">
            ✕ Fermer
          </Link>
          <button
            type="button"
            onClick={() => setAide("Mettre l'image en fond d'écran")}
            aria-label="Aide : mettre en fond d'écran"
            className="plein-ecran-pastille"
          >
            ?
          </button>
        </div>
        <div className="absolute inset-x-0 bottom-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <EnregistrerFond
            src={src}
            nomFichier={nomFichier}
            apresPartage={apresPartage}
          />
          <p className="plein-ecran-indice mt-2 text-center text-sm">
            Touche l&apos;image pour masquer les boutons
          </p>
        </div>
      </div>
      {aide && <AideFond titre={aide} fermer={fermerAide} />}
    </main>
  );
}
