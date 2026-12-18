import Link from "next/link";
import { notFound } from "next/navigation";
import { Carte } from "@/components/Carte";
import { estProprietaire } from "@/lib/auth/membre";
import { carteDuFond, libellePublication } from "@/lib/collections/apercu";
import {
  collectionDuDepot,
  datesDePublication,
} from "@/lib/collections/catalogue";

// Largeur d'une carte : 3 par ligne sur l'iPhone 13 (390 px, marges de 16 px, écarts de 10 px).
const LARGEUR = 112;

// Aperçu d'une collection (US-10) : toi seul ; toutes ses cartes, et leur fond d'écran plein écran (`?fond=3`).
export default async function ApercuCollection({
  params,
  searchParams,
}: {
  params: Promise<{ collection: string }>;
  searchParams: Promise<{ fond?: string | string[] }>;
}) {
  if (!(await estProprietaire())) notFound();
  const collection = collectionDuDepot((await params).collection);
  if (!collection) notFound();
  const fond = carteDuFond(collection, (await searchParams).fond);
  const dates = await datesDePublication();
  const total = collection.cartes.length;
  const adresse = `/apercu/${collection.slug}`;

  return (
    <main className="min-h-dvh px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Link
        href="/apercu"
        className="inline-block py-2 font-semibold text-or-texte"
      >
        ‹ Aperçu
      </Link>
      <h1 className="mt-2 text-2xl font-black">{collection.nom}</h1>
      <p className="mt-1 text-sm text-doux">
        {collection.oeuvre} · {total} cartes ·{" "}
        {libellePublication(dates.get(collection.slug))}
      </p>
      <ul className="mt-6 grid grid-cols-3 justify-items-center gap-x-2.5 gap-y-4">
        {collection.cartes.map((carte) => (
          <li key={carte.id}>
            <Link
              href={`${adresse}?fond=${carte.numero}`}
              scroll={false}
              aria-label={`Fond d'écran : ${carte.titre}`}
            >
              <Carte
                carte={carte}
                total={total}
                accent={collection.accent}
                logo={collection.logo}
                largeur={LARGEUR}
              />
            </Link>
          </li>
        ))}
      </ul>
      {fond && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Fond d'écran : ${fond.titre}`}
          className="plein-ecran"
        >
          {/* Fond d'écran 1179 × 2556 déjà préparé (ADR-02) : pas d'optimisation de Next.js. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={fond.fond}
            alt={fond.titre}
            className="size-full object-cover"
          />
          <Link href={adresse} scroll={false} className="plein-ecran-fermer">
            Fermer
          </Link>
        </div>
      )}
    </main>
  );
}
