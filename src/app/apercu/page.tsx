import Link from "next/link";
import { notFound } from "next/navigation";
import { estProprietaire } from "@/lib/auth/membre";
import { libellePublication } from "@/lib/collections/apercu";
import {
  collectionsDuDepot,
  datesDePublication,
} from "@/lib/collections/catalogue";

// Aperçu (US-10) : toi seul ; toutes les collections du dépôt, publiées ou non. Aucun tirage.
export default async function Apercu() {
  if (!(await estProprietaire())) notFound();
  const collections = collectionsDuDepot();
  const dates = await datesDePublication();
  return (
    <main className="min-h-dvh px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Link href="/" className="inline-block py-2 font-semibold text-or-texte">
        ‹ Accueil
      </Link>
      <h1 className="mt-2 text-2xl font-black">Aperçu</h1>
      <p className="mt-1 text-sm text-doux">
        Toutes les collections du dépôt, avant et après leur publication.
      </p>
      {collections.length === 0 ? (
        <p className="mt-8 text-center text-doux">
          Aucune collection dans le dépôt.
        </p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {collections.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/apercu/${c.slug}`}
                className="flex items-center gap-3 rounded-xl border border-bordure bg-surface p-3"
              >
                <span
                  className="size-11 shrink-0 rounded-lg"
                  style={{ background: c.accent }}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block font-bold">{c.nom}</span>
                  <span className="block text-sm text-doux">
                    {c.cartes.length} cartes ·{" "}
                    {libellePublication(dates.get(c.slug))}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
