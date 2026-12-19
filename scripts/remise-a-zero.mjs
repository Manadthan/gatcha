// Tâche GitHub « Remettre mes tirages à zéro » (.github/workflows/remise-a-zero.yml, étape 4, DESIGN v1.2 ADR-04) :
// efface les tirages du propriétaire, jamais ceux d'un ami, pour retester le tirage. Lancée à la main, avec « oui »
// tapé dans le formulaire.
//
// Usage : CONFIRMATION=oui SUPABASE_ACCESS_TOKEN=… SUPABASE_PROJECT_REF=… node scripts/remise-a-zero.mjs

/** Seul « oui » (casse et espaces ignorés) lance l'effacement. */
export function confirmationValide(texte) {
  return typeof texte === "string" && texte.trim().toLowerCase() === "oui";
}

/** Une seule requête : les tirages des comptes de rôle « proprietaire », et leur nombre. */
export const REQUETE_REMISE_A_ZERO = `
with effaces as (
  delete from gatcha.tirages t
   using gatcha.membres m
   where m.user_id = t.user_id
     and m.role = 'proprietaire'
  returning t.carte_id
)
select count(*)::int as effaces from effaces;
`;

async function principal() {
  const {
    CONFIRMATION: confirmation,
    SUPABASE_ACCESS_TOKEN: jeton,
    SUPABASE_PROJECT_REF: ref,
  } = process.env;
  if (!confirmationValide(confirmation)) {
    throw new Error(
      "Rien n'est effacé : tape « oui » dans le formulaire pour confirmer.",
    );
  }
  for (const [nom, valeur] of Object.entries({
    SUPABASE_ACCESS_TOKEN: jeton,
    SUPABASE_PROJECT_REF: ref,
  })) {
    if (!valeur)
      throw new Error(
        `Secret GitHub manquant : ${nom} (Settings → Secrets and variables → Actions)`,
      );
  }
  const reponse = await fetch(
    `https://api.supabase.com/v1/projects/${ref}/database/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${jeton}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: REQUETE_REMISE_A_ZERO }),
    },
  );
  const texte = await reponse.text();
  if (!reponse.ok) throw new Error(`HTTP ${reponse.status} : ${texte}`);
  const [{ effaces }] = JSON.parse(texte);
  console.log(
    effaces === 0
      ? "Aucun tirage à effacer : tu repars déjà de zéro."
      : `Tirages effacés : ${effaces}. L'accueil te repropose un tirage.`,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  principal().catch((erreur) => {
    console.error(erreur.message);
    process.exit(1);
  });
}
