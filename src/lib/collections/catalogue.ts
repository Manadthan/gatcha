import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CollectionDuManifeste, Manifeste } from "./apercu";
import donnees from "./manifeste.json";

// Manifeste lu côté serveur seulement (ADR-02) : un ami ne reçoit jamais les adresses des cartes qu'il n'a pas.
const manifeste = donnees as Manifeste;

/** Toutes les collections du dépôt, publiées ou non (ADR-01). */
export function collectionsDuDepot(): CollectionDuManifeste[] {
  return manifeste.collections;
}

export function collectionDuDepot(slug: string): CollectionDuManifeste | null {
  return manifeste.collections.find((c) => c.slug === slug) ?? null;
}

/** Date de première publication de chaque collection présente en base (RLS : membres seulement). */
export async function datesDePublication(): Promise<Map<string, string>> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("collections")
    .select("slug, publiee_le");
  if (error) throw new Error(`Collections publiées : ${error.message}`);
  return new Map(data.map((c) => [c.slug, c.publiee_le]));
}
