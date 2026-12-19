import { Carte } from "@/components/Carte";
import { CompteARebours } from "@/components/CompteARebours";
import { LigneCollection } from "@/components/LigneCollection";
import { MenuCompte } from "@/components/MenuCompte";
import { estProprietaire, pseudoConnecte } from "@/lib/auth/membre";
import { chargerAccueil } from "@/lib/tirage/charger";
import { libelleRebours, prochainMinuitDeParis } from "@/lib/tirage/jour";

/**
 * Accueil (US-04, maquettes 01 et 04) : en tête, « Ta carte du jour t'attend » ou la carte tirée aujourd'hui et le
 * temps avant minuit (heure de Paris) ; puis les collections publiées. Sans barre d'onglets : elle arrive avec
 * « Mes cartes » (étape 5).
 */
export default async function Accueil() {
  const maintenant = new Date();
  const [pseudo, proprietaire, { lignes, carteDuJour, toutComplete }] =
    await Promise.all([
      pseudoConnecte(),
      estProprietaire(),
      chargerAccueil(maintenant),
    ]);
  const totalDuJour = carteDuJour
    ? lignes.find((l) => l.collection.slug === carteDuJour.collection.slug)
        ?.total
    : undefined;

  return (
    <main className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <header className="flex items-center justify-between pr-2.5 pl-[18px]">
        <p className="text-[22px] leading-none font-black tracking-[0.04em] text-or-texte">
          GATCHA
        </p>
        <MenuCompte pseudo={pseudo} proprietaire={proprietaire} />
      </header>

      <div className="flex flex-1 flex-col gap-4 px-4 pt-3">
        {lignes.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-2 text-center">
            <h1 className="font-semibold">
              Les premières cartes arrivent bientôt.
            </h1>
            <p className="mt-3 text-balance text-doux">
              Une carte par jour, un fond d&apos;écran pour toujours.
            </p>
          </div>
        ) : carteDuJour && totalDuJour ? (
          <section className="flex items-center gap-4 rounded-2xl border border-bordure bg-surface p-3.5">
            <Carte
              carte={carteDuJour.carte}
              total={totalDuJour}
              accent={carteDuJour.collection.accent}
              logo={carteDuJour.collection.logo}
              largeur={84}
            />
            <div className="min-w-0">
              <p className="text-doux">Carte du jour</p>
              <h1 className="text-xl leading-tight font-bold">
                {carteDuJour.carte.titre}
              </h1>
              <p className="mt-2 font-bold text-or-texte">
                Prochaine carte dans{" "}
                <CompteARebours
                  initial={libelleRebours(
                    prochainMinuitDeParis(maintenant).getTime() -
                      maintenant.getTime(),
                  )}
                />
              </p>
              <p className="mt-1 text-sm text-doux">À minuit, heure de Paris</p>
            </div>
          </section>
        ) : toutComplete ? (
          <div className="px-1">
            <h1 className="text-[28px] leading-tight font-black">
              Tu as toutes les cartes !
            </h1>
            <p className="mt-1 text-doux">
              La prochaine collection arrive bientôt.
            </p>
          </div>
        ) : (
          <div className="px-1">
            <h1 className="text-[28px] leading-tight font-black">
              Ta carte du jour t&apos;attend
            </h1>
            <p className="mt-1 text-doux">
              Choisis une collection, puis tire ta carte.
            </p>
            {proprietaire && (
              <p className="mt-1 text-sm font-semibold text-or-texte">
                Propriétaire : tirages sans limite.
              </p>
            )}
          </div>
        )}

        {carteDuJour && toutComplete && (
          <p className="px-1 text-doux">
            Tu as toutes les cartes ! La prochaine collection arrive bientôt.
          </p>
        )}

        {lignes.length > 0 && (
          <ul className="flex flex-col gap-3" aria-label="Collections">
            {lignes.map((ligne) => (
              <LigneCollection
                key={ligne.collection.slug}
                ligne={ligne}
                tirable={!carteDuJour && !ligne.complete}
              />
            ))}
          </ul>
        )}
      </div>

      <p className="mt-6 px-6 text-center text-xs text-doux">
        Projet de fan, non affilié aux ayants droit des œuvres.
      </p>
    </main>
  );
}
