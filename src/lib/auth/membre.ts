import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Pseudo du membre connecté (table gatcha.membres, RLS : sa ligne). Sans ligne (compte qui a l'accès mais pas encore
 * de pseudo), le début de l'e-mail en tient lieu.
 */
export async function pseudoConnecte(): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "?";
  const { data } = await supabase
    .from("membres")
    .select("pseudo")
    .eq("user_id", user.id)
    .maybeSingle();
  return data?.pseudo ?? user.email?.split("@")[0] ?? "?";
}

/** Rôle « proprietaire » vérifié en base (gatcha.est_proprietaire(), jeton « gatcha » compris), pas dans la session. */
export async function estProprietaire(): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("est_proprietaire");
  return !error && data === true;
}
