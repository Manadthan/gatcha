"use client";

import { useEffect, useRef, useState } from "react";
import { estAnnulation, modeEnregistrement } from "@/lib/fond/enregistrer";

type Etat =
  | { type: "chargement" }
  | { type: "pret" }
  | { type: "message"; texte: string }
  | { type: "erreur"; texte: string };

/**
 * Bouton « Enregistrer » d'un fond d'écran (ADR-06). Le fichier est préparé dès l'ouverture : Safari n'accepte le
 * partage que pendant le toucher, sans attente (téléchargement) entre le toucher et l'appel. `apresPartage` : appelé
 * quand la feuille de partage a été menée à son terme (l'aide de US-09 suit).
 */
export function EnregistrerFond({
  src,
  nomFichier,
  apresPartage,
}: {
  src: string;
  nomFichier: string;
  apresPartage?: () => void;
}) {
  const fichier = useRef<File | null>(null);
  const [etat, setEtat] = useState<Etat>({ type: "chargement" });

  useEffect(() => {
    let actif = true;
    fetch(src)
      .then((reponse) => {
        if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
        return reponse.blob();
      })
      .then((blob) => {
        if (!actif) return;
        fichier.current = new File([blob], nomFichier, { type: blob.type });
        setEtat({ type: "pret" });
      })
      .catch(() => {
        if (actif) {
          setEtat({
            type: "erreur",
            texte: "Image introuvable : recharge la page.",
          });
        }
      });
    return () => {
      actif = false;
    };
  }, [src, nomFichier]);

  function enregistrer() {
    const f = fichier.current;
    if (!f) return;
    if (modeEnregistrement(navigator, f) === "partage") {
      navigator.share({ files: [f] }).then(
        () => {
          setEtat({
            type: "message",
            texte:
              "C'est fait : si tu as choisi « Enregistrer l'image », elle est dans Photos.",
          });
          apresPartage?.();
        },
        (erreur: unknown) => {
          if (estAnnulation(erreur)) return;
          const nom = erreur instanceof Error ? erreur.name : "inconnue";
          setEtat({
            type: "erreur",
            texte: `Le partage a échoué (${nom}). Appui long sur l'image, puis « Enregistrer dans Photos ».`,
          });
        },
      );
      return;
    }
    const url = URL.createObjectURL(f);
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = f.name;
    lien.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setEtat({ type: "message", texte: "Image téléchargée." });
  }

  return (
    <div className="flex flex-col gap-3">
      <p
        role="status"
        className={
          etat.type === "message" || etat.type === "erreur"
            ? "rounded-2xl bg-surface/90 px-4 py-3 text-sm text-texte"
            : "sr-only"
        }
      >
        {etat.type === "message" || etat.type === "erreur" ? etat.texte : ""}
      </p>
      <button
        type="button"
        onClick={enregistrer}
        disabled={etat.type === "chargement"}
        className="h-12 rounded-full bg-or font-bold text-sur-or disabled:opacity-60"
      >
        {etat.type === "chargement" ? "Préparation…" : "Enregistrer"}
      </button>
    </div>
  );
}
