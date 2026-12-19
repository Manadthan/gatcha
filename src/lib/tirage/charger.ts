import "server-only";
import { accueil, type Accueil } from "@/lib/collections/accueil";
import { collectionsDuDepot } from "@/lib/collections/catalogue";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Données de l'accueil (US-04) : collections et cartes publiées, et les tirages du membre connecté (RLS : les
 * siens seulement). Le reste (titres, images) vient du manifeste, lu côté serveur seulement (ADR-02).
 */
export async function chargerAccueil(
  maintenant = new Date(),
): Promise<Accueil> {
  const supabase = await createSupabaseServerClient();
  const [collections, cartes, tirages, proprietaire] = await Promise.all([
    supabase.from("collections").select("slug, publiee_le"),
    supabase.from("cartes").select("id, collection"),
    supabase.from("tirages").select("carte_id, jour, tire_le"),
    // Le propriétaire tire sans limite par jour (SPEC v1.2) ; la base le vérifie aussi dans tirer().
    supabase.rpc("est_proprietaire"),
  ]);
  for (const { error } of [collections, cartes, tirages, proprietaire]) {
    if (error) throw new Error(`Accueil : ${error.message}`);
  }
  return accueil({
    collections: collectionsDuDepot(),
    publiees: new Map(
      (collections.data ?? []).map((c) => [c.slug, c.publiee_le]),
    ),
    cartesPubliees: cartes.data ?? [],
    tirages: tirages.data ?? [],
    maintenant,
    illimite: proprietaire.data === true,
  });
}
