"use server";

import type { RectoDeCarte } from "@/components/Carte";
import { collectionsDuDepot } from "@/lib/collections/catalogue";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { carteTiree, messageErreurTirage } from "@/lib/tirage/resultat";

export type CarteRevelee = {
  /** false : la carte du jour était déjà tirée (autre onglet, autre appareil). */
  nouvelle: boolean;
  /** Identifiant de la carte (« minish-cap-03 ») : lien vers son fond d'écran. */
  id: string;
  carte: RectoDeCarte;
  collection: { nom: string; accent: string; logo: string };
  obtenues: number;
  total: number;
};

export type ResultatTirage =
  { ok: true; revelee: CarteRevelee } | { ok: false; erreur: string };

/**
 * Tire la carte du jour (US-05) : la base choisit et enregistre (gatcha.tirer(), ADR-04). Seule la carte tirée est
 * renvoyée au navigateur (ADR-02).
 */
export async function tirerCarte(slug: string): Promise<ResultatTirage> {
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,40}$/.test(slug)) {
    return { ok: false, erreur: messageErreurTirage("P0002") };
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("tirer", { collection: slug });
  const tiree = data?.[0];
  if (error || !tiree) {
    return { ok: false, erreur: messageErreurTirage(error?.code) };
  }
  const trouvee = carteTiree(collectionsDuDepot(), tiree.carte);
  if (!trouvee) return { ok: false, erreur: messageErreurTirage(undefined) };
  const { carte, collection } = trouvee;

  // Progression après le tirage : tes cartes de la collection (RLS) sur ses cartes publiées.
  const [obtenues, total] = await Promise.all([
    supabase
      .from("tirages")
      .select("carte_id", { count: "exact", head: true })
      .like("carte_id", `${collection.slug}-%`),
    supabase
      .from("cartes")
      .select("id", { count: "exact", head: true })
      .eq("collection", collection.slug),
  ]);
  return {
    ok: true,
    revelee: {
      nouvelle: tiree.nouvelle,
      id: carte.id,
      carte: { titre: carte.titre, numero: carte.numero, carte: carte.carte },
      collection: {
        nom: collection.nom,
        accent: collection.accent,
        logo: collection.logo,
      },
      obtenues: obtenues.count ?? 1,
      total: total.count ?? collection.cartes.length,
    },
  };
}
