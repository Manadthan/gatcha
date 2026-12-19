import type { Metadata } from "next";
import { BarreOnglets } from "@/components/BarreOnglets";
import { Carte } from "@/components/Carte";
import { DosDeCarte } from "@/components/DosDeCarte";
import { EnTete } from "@/components/EnTete";
import { estProprietaire, pseudoConnecte } from "@/lib/auth/membre";
import { chargerMesCartes } from "@/lib/cartes/charger";

export const metadata: Metadata = { title: "Mes cartes · Gatcha" };

// Largeur d'une carte de la grille : 3 par ligne sur l'iPhone 13 (390 px, marges 16 px, écarts 12 px).
const LARGEUR = 108;

/**
 * Mes cartes (US-07, maquette 05) : par collection (logo, « 3 / 4 », grille dans l'ordre des numéros, manquantes en
 * dos de carte avec leur numéro). L'affichage « Par date » arrive dans la PR suivante.
 */
export default async function MesCartes() {
  const [pseudo, proprietaire, parCollection] = await Promise.all([
    pseudoConnecte(),
    estProprietaire(),
    chargerMesCartes(),
  ]);

  return (
    <main className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)] pb-[calc(5rem+env(safe-area-inset-bottom))]">
      <EnTete pseudo={pseudo} proprietaire={proprietaire} />

      <div className="flex flex-col gap-4 px-4 pt-3">
        <h1 className="px-1 text-[28px] leading-tight font-black">
          Mes cartes
        </h1>

        {parCollection.length === 0 ? (
          <p className="px-1 text-doux">
            Les premières cartes arrivent bientôt.
          </p>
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
                    <li key={c.carte.id} aria-label={c.carte.titre}>
                      <Carte
                        carte={c.carte}
                        total={total}
                        accent={collection.accent}
                        logo={collection.logo}
                        largeur={LARGEUR}
                      />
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
