import "server-only";
import { collectionsDuDepot } from "@/lib/collections/catalogue";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { mesCartes } from "./historique";

/** « Mes cartes » (US-07) : cartes publiées et tirages du membre connecté (RLS : les siens seulement). */
export async function chargerMesCartes() {
  const supabase = await createSupabaseServerClient();
  const [cartes, tirages] = await Promise.all([
    supabase.from("cartes").select("id, collection"),
    supabase.from("tirages").select("carte_id, tire_le"),
  ]);
  for (const { error } of [cartes, tirages]) {
    if (error) throw new Error(`Mes cartes : ${error.message}`);
  }
  return mesCartes({
    collections: collectionsDuDepot(),
    cartesPubliees: cartes.data ?? [],
    tirages: tirages.data ?? [],
  });
}
