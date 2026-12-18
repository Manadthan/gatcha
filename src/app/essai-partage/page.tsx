import type { Metadata } from "next";
import { EnregistrerFond } from "@/components/EnregistrerFond";

export const metadata: Metadata = {
  title: "Essai du fond d'écran — Gatcha",
};

const IMAGE = "/essai/fond.jpg";

// Page provisoire (étape 1, #21) : vérifie sur l'iPhone le partage natif d'ADR-06 avec une image neutre.
// Retirée à l'étape 5, quand le vrai fond d'écran (US-09) la remplace.
export default function EssaiPartage() {
  return (
    <main className="fixed inset-0 bg-fond">
      {/* eslint-disable-next-line @next/next/no-img-element -- l'appui long doit enregistrer l'image exacte (1179 × 2556), pas une version réduite par Next.js */}
      <img
        src={IMAGE}
        alt="Fond d'écran d'essai Gatcha"
        className="h-full w-full object-cover"
      />
      <div className="absolute inset-x-0 bottom-0 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <EnregistrerFond src={IMAGE} nomFichier="gatcha-essai.jpg" />
      </div>
    </main>
  );
}
