import Link from "next/link";
import { seDeconnecter } from "@/app/actions/auth";

/**
 * Initiale du pseudo en haut à droite (maquettes, choix 1) ; un appui ouvre « Se déconnecter » (US-03), et pour le
 * propriétaire « Aperçu » (US-10).
 */
export function MenuCompte({
  pseudo,
  proprietaire = false,
}: {
  pseudo: string;
  proprietaire?: boolean;
}) {
  return (
    <details className="relative">
      <summary
        aria-label={`Compte de ${pseudo}`}
        className="grid size-11 cursor-pointer list-none place-items-center [&::-webkit-details-marker]:hidden"
      >
        <span className="grid size-[34px] place-items-center rounded-full border border-bordure bg-surface text-sm font-bold text-doux">
          {pseudo.charAt(0).toUpperCase()}
        </span>
      </summary>
      <div className="absolute top-12 right-0 z-10 min-w-52 rounded-xl border border-bordure bg-surface p-1.5 text-left shadow-lg">
        <p className="px-3 py-2 text-sm text-doux">{pseudo}</p>
        {proprietaire && (
          <Link
            href="/apercu"
            className="flex h-11 items-center rounded-lg px-3 font-semibold"
          >
            Aperçu
          </Link>
        )}
        <form action={seDeconnecter}>
          <button
            type="submit"
            className="h-11 w-full rounded-lg px-3 text-left font-semibold"
          >
            Se déconnecter
          </button>
        </form>
      </div>
    </details>
  );
}
