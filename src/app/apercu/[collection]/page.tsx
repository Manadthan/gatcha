import Link from "next/link";
import { notFound } from "next/navigation";
import { Carte } from "@/components/Carte";
import { estProprietaire } from "@/lib/auth/membre";
import { carteParNumero, libellePublication } from "@/lib/collections/apercu";
import {
  collectionDuDepot,
  datesDePublication,
} from "@/lib/collections/catalogue";

// Largeur d'une carte : 3 par ligne sur l'iPhone 13 (390 px, marges de 16 px, écarts de 10 px) ; en grand, presque
// toute la largeur.
const LARGEUR = 112;
const LARGEUR_GRANDE = 340;

// Aperçu d'une collection (US-10) : toi seul ; toutes ses cartes. Toucher une carte l'affiche en grand (`?carte=3`),
// toucher la carte en grand ouvre son fond d'écran plein écran (`?fond=3`, demande du 18/12).
export default async function ApercuCollection({
  params,
  searchParams,
}: {
  params: Promise<{ collection: string }>;
  searchParams: Promise<{
    carte?: string | string[];
    fond?: string | string[];
  }>;
}) {
  if (!(await estProprietaire())) notFound();
  const collection = collectionDuDepot((await params).collection);
  if (!collection) notFound();
  const recherche = await searchParams;
  const fond = carteParNumero(collection, recherche.fond);
  const enGrand = fond ? null : carteParNumero(collection, recherche.carte);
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
              href={`${adresse}?carte=${carte.numero}`}
              scroll={false}
              aria-label={`Carte en grand : ${carte.titre}`}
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
      {enGrand && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Carte : ${enGrand.titre}`}
          className="plein-ecran grid place-items-center"
        >
          <Link
            href={`${adresse}?fond=${enGrand.numero}`}
            scroll={false}
            aria-label={`Fond d'écran : ${enGrand.titre}`}
          >
            <Carte
              carte={enGrand}
              total={total}
              accent={collection.accent}
              logo={collection.logo}
              largeur={LARGEUR_GRANDE}
            />
          </Link>
          <Link href={adresse} scroll={false} className="plein-ecran-fermer">
            Fermer
          </Link>
        </div>
      )}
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
