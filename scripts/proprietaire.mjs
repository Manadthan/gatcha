// Tâche GitHub « Propriétaire » (.github/workflows/proprietaire.yml, étape 2, ADR-03 point 1) : donne au compte du
// propriétaire ses trois sites dans app_metadata.sites et crée sa ligne gatcha.membres. Lancée une fois, à la
// main ; relançable sans effet de bord. L'e-mail vient du formulaire de la tâche, jamais du dépôt.
//
// Usage : EMAIL=… PSEUDO=… SUPABASE_ACCESS_TOKEN=… SUPABASE_PROJECT_REF=… node scripts/proprietaire.mjs

export const SITES_DU_PROPRIETAIRE = ["mon-site-sdlc", "sega-db", "gatcha"];

const EMAIL = /^[^\s@'"\\]+@[^\s@'"\\]+\.[^\s@'"\\]+$/;
const PSEUDO = /^[A-Za-z0-9-]{3,20}$/; // même règle que gatcha.membres (migration 0001)

/** Requête SQL, après vérification stricte des deux valeurs (aucune apostrophe possible : pas d'injection). */
export function requeteProprietaire(email, pseudo) {
  if (typeof email !== "string" || !EMAIL.test(email.trim())) {
    throw new Error("E-mail invalide.");
  }
  if (typeof pseudo !== "string" || !PSEUDO.test(pseudo.trim())) {
    throw new Error("Pseudo invalide : 3 à 20 lettres, chiffres ou tirets.");
  }
  const sites = SITES_DU_PROPRIETAIRE.map((s) => `'${s}'`).join(", ");
  return `
do $proprietaire$
declare
  compte uuid;
begin
  select id into compte from auth.users where lower(email) = lower('${email.trim()}');
  if compte is null then
    raise exception 'Aucun compte avec cet e-mail : utiliser celui du compte mon-site-sdlc.';
  end if;
  if exists (select 1 from gatcha.membres where role = 'proprietaire' and user_id <> compte) then
    raise exception 'Un autre compte est déjà propriétaire de Gatcha : rien n''est changé.';
  end if;
  -- Sites déjà présents gardés, les trois du propriétaire ajoutés (ADR-03).
  update auth.users
     set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object(
       'sites',
       (select jsonb_agg(distinct site order by site)
          from (select jsonb_array_elements_text(coalesce(raw_app_meta_data -> 'sites', '[]'::jsonb)) as site
                union
                select unnest(array[${sites}])) as tous)
     )
   where id = compte;
  insert into gatcha.membres (user_id, pseudo, role)
  values (compte, '${pseudo.trim()}', 'proprietaire')
  on conflict (user_id) do update set pseudo = excluded.pseudo, role = 'proprietaire';
end
$proprietaire$;

select m.pseudo, m.role, u.raw_app_meta_data -> 'sites' as sites
  from gatcha.membres m join auth.users u on u.id = m.user_id
 where m.role = 'proprietaire';
`;
}

async function principal() {
  const {
    EMAIL: email,
    PSEUDO: pseudo,
    SUPABASE_ACCESS_TOKEN: jeton,
    SUPABASE_PROJECT_REF: ref,
  } = process.env;
  for (const [nom, valeur] of Object.entries({
    SUPABASE_ACCESS_TOKEN: jeton,
    SUPABASE_PROJECT_REF: ref,
  })) {
    if (!valeur)
      throw new Error(
        `Secret GitHub manquant : ${nom} (Settings → Secrets and variables → Actions)`,
      );
  }
  const requete = requeteProprietaire(email, pseudo);
  const reponse = await fetch(
    `https://api.supabase.com/v1/projects/${ref}/database/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${jeton}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: requete }),
    },
  );
  const texte = await reponse.text();
  if (!reponse.ok) throw new Error(`HTTP ${reponse.status} : ${texte}`);
  console.log("Propriétaire de Gatcha :", texte);
  console.log(
    "Prochaine étape : te connecter (ou te reconnecter) sur Gatcha pour recevoir l'accès dans ton jeton.",
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  principal().catch((erreur) => {
    console.error(erreur.message);
    process.exit(1);
  });
}
