import type { Metadata } from "next";
import Link from "next/link";
import { BarreOnglets } from "@/components/BarreOnglets";
import { Carte } from "@/components/Carte";
import { DosDeCarte } from "@/components/DosDeCarte";
import { EnTete } from "@/components/EnTete";
import { estProprietaire, pseudoConnecte } from "@/lib/auth/membre";
import { chargerMesCartes } from "@/lib/cartes/charger";
import { dateDuTirage } from "@/lib/cartes/historique";

export const metadata: Metadata = { title: "Mes cartes · Gatcha" };

// Largeur d'une carte de la grille : 3 par ligne sur l'iPhone 13 (390 px, marges 16 px, écarts 12 px).
const LARGEUR = 108;

/**
 * Mes cartes (US-07, maquette 05) : par collection (logo, « 3 / 4 », grille dans l'ordre des numéros, manquantes en
 * dos de carte avec leur numéro) ou par date (?vue=date), de la plus récente à la plus ancienne.
 */
export default async function MesCartes({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string }>;
}) {
  const parDateDemandee = (await searchParams).vue === "date";
  const [pseudo, proprietaire, { parCollection, parDate }] = await Promise.all([
    pseudoConnecte(),
    estProprietaire(),
    chargerMesCartes(),
  ]);
  const maintenant = new Date();

  return (
    <main className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)] pb-[calc(5rem+env(safe-area-inset-bottom))]">
      <EnTete pseudo={pseudo} proprietaire={proprietaire} />

      <div className="flex flex-col gap-4 px-4 pt-3">
        <h1 className="px-1 text-[28px] leading-tight font-black">
          Mes cartes
        </h1>

        <nav
          aria-label="Affichage"
          className="grid grid-cols-2 rounded-xl border border-bordure bg-surface p-1"
        >
          {(
            [
              ["Par collection", "/cartes", !parDateDemandee],
              ["Par date", "/cartes?vue=date", parDateDemandee],
            ] as const
          ).map(([libelle, href, actif]) => (
            <Link
              key={href}
              href={href}
              aria-current={actif ? "page" : undefined}
              className={`grid min-h-11 place-items-center rounded-lg font-semibold ${
                actif ? "bg-fond text-texte" : "text-doux"
              }`}
            >
              {libelle}
            </Link>
          ))}
        </nav>

        {parCollection.length === 0 ? (
          <p className="px-1 text-doux">
            Les premières cartes arrivent bientôt.
          </p>
        ) : parDateDemandee ? (
          parDate.length === 0 ? (
            <p className="px-1 text-doux">
              Pas encore de carte. Tire ta première carte depuis l&apos;onglet «
              Tirer ».
            </p>
          ) : (
            <ul
              aria-label="Mes cartes par date"
              className="flex flex-col gap-3"
            >
              {parDate.map(({ carte, collection, total, tireLe }) => (
                <li key={carte.id}>
                  <Link
                    href={`/cartes/${carte.id}`}
                    className="flex items-center gap-4 rounded-2xl border border-bordure bg-surface p-3"
                  >
                    <Carte
                      carte={carte}
                      total={total}
                      accent={collection.accent}
                      logo={collection.logo}
                      largeur={64}
                    />
                    <div className="min-w-0">
                      <p className="leading-tight font-bold">{carte.titre}</p>
                      <p className="text-sm text-doux">
                        {collection.nom} · N° {carte.numero}
                      </p>
                      <p className="mt-1 text-sm text-or-texte">
                        Tirée le {dateDuTirage(tireLe, maintenant)}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )
        ) : (
          parCollection.map(({ collection, obtenues, total, cases }) => (
            <section
              key={collection.slug}
              aria-label={collection.nom}
              className="flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-3 px-1">
                <h2>
                  {/* eslint-disable-next-line @next/next/no-img-element -- logo déjà réduit (public/c/) */}
                  <img
                    src={collection.logo}
                    alt={collection.nom}
                    className="h-12 w-auto max-w-[220px] object-contain"
                  />
                </h2>
                <p className="text-lg font-bold text-doux">
                  {obtenues} / {total}
                </p>
              </div>
              <ul className="grid grid-cols-3 justify-items-center gap-3">
                {cases.map((c) =>
                  c.obtenue ? (
                    <li key={c.carte.id}>
                      <Link
                        href={`/cartes/${c.carte.id}`}
                        aria-label={c.carte.titre}
                        className="block"
                      >
                        <Carte
                          carte={c.carte}
                          total={total}
                          accent={collection.accent}
                          logo={collection.logo}
                          largeur={LARGEUR}
                        />
                      </Link>
                    </li>
                  ) : (
                    <li
                      key={c.numero}
                      aria-label={`N° ${c.numero}, pas encore tirée`}
                    >
                      <DosDeCarte
                        largeur={LARGEUR}
                        accent={collection.accent}
                        numero={c.numero}
                      />
                    </li>
                  ),
                )}
              </ul>
            </section>
          ))
        )}
      </div>

      <BarreOnglets actif="cartes" />
    </main>
  );
}
