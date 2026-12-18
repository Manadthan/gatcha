"use server";

import { redirect } from "next/navigation";
import {
  aAccesGatcha,
  adresseDeRetour,
  MESSAGE_ACCES_REFUSE,
  messageErreurConnexion,
} from "@/lib/auth/acces";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type EtatConnexion = { erreur: string | null; email: string };

/** Connexion par e-mail et mot de passe (US-03) ; la session est gardée dans les cookies de cet appareil. */
export async function seConnecter(
  _precedent: EtatConnexion,
  donnees: FormData,
): Promise<EtatConnexion> {
  const email = String(donnees.get("email") ?? "").trim();
  const motDePasse = String(donnees.get("mot-de-passe") ?? "");
  if (!email || !motDePasse) {
    return { erreur: "Saisis ton e-mail et ton mot de passe.", email };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: motDePasse,
  });
  if (error) {
    return { erreur: messageErreurConnexion(error.status), email };
  }
  // Compte d'un autre site du projet (ADR-03) : aucune session gardée ici.
  if (!aAccesGatcha(data.user.app_metadata)) {
    await supabase.auth.signOut({ scope: "local" });
    return { erreur: MESSAGE_ACCES_REFUSE, email };
  }
  redirect(adresseDeRetour(String(donnees.get("suite") ?? "")));
}

/** « Se déconnecter » : ferme la session de cet appareil seulement (US-03). */
export async function seDeconnecter(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/connexion");
}
