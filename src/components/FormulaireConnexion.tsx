"use client";

import { useActionState } from "react";
import { seConnecter, type EtatConnexion } from "@/app/actions/auth";

const champ =
  "h-[50px] w-full rounded-xl border border-bordure bg-surface px-3.5 text-base text-texte placeholder:text-doux focus:border-or focus:outline-none";
const etiquette = "mb-1.5 ml-0.5 block text-[13px] font-bold";

/** Formulaire de la maquette 09 (US-03) : e-mail, mot de passe, un seul message d'erreur. */
export function FormulaireConnexion({
  suite,
  erreurInitiale,
}: {
  suite: string;
  erreurInitiale: string | null;
}) {
  const [etat, action, enCours] = useActionState<EtatConnexion, FormData>(
    seConnecter,
    { erreur: erreurInitiale, email: "" },
  );

  return (
    <form action={action} className="w-full text-left">
      <input type="hidden" name="suite" value={suite} />
      <label htmlFor="email" className={etiquette}>
        Adresse e-mail
      </label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="username"
        inputMode="email"
        autoCapitalize="none"
        placeholder="toi@exemple.fr"
        defaultValue={etat.email}
        required
        className={`${champ} mb-3`}
      />
      <label htmlFor="mot-de-passe" className={etiquette}>
        Mot de passe
      </label>
      <input
        id="mot-de-passe"
        name="mot-de-passe"
        type="password"
        autoComplete="current-password"
        required
        className={champ}
      />
      {etat.erreur ? (
        <p role="alert" className="mt-3 text-sm font-semibold text-erreur">
          {etat.erreur}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={enCours}
        className="mt-5 h-[50px] w-full rounded-[14px] bg-or text-base font-extrabold text-sur-or disabled:opacity-60"
      >
        {enCours ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
