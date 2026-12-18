// Publication des collections (ADR-01, docs/avancement/etape-03.md) : SQL qui ajoute en base les collections et
// cartes du dépôt qui n'y sont pas encore. Jamais de suppression ni de modification : une ligne déjà publiée garde
// sa date (on conflict do nothing).
//
//   node scripts/publier.mjs     écrit le SQL sur la sortie (rien s'il n'y a aucune collection)
//
// Lancé au merge sur main par deploy-db.yml, après les migrations ; le SQL est envoyé à la base de production par
// la tâche. Le contrôle des images et des cartes retirées est fait avant, en CI (npm run collections -- --verifier).
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { idCarte, lireCollection } from "../src/lib/collections/format.ts";

/** Collections du dépôt, vérifiées ; une seule erreur suffit à ne rien publier. */
export async function lireCollections(racine = process.cwd()) {
  const dossier = join(racine, "collections");
  const entrees = await readdir(dossier, { withFileTypes: true }).catch(
    () => [],
  );
  const slugs = entrees
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  const collections = [];
  const erreurs = [];
  for (const slug of slugs) {
    let donnees;
    try {
      donnees = JSON.parse(
        await readFile(join(dossier, slug, "collection.json"), "utf8"),
      );
    } catch (e) {
      erreurs.push(`${slug} : collection.json illisible (${e.message}).`);
      continue;
    }
    const lecture = lireCollection(slug, donnees);
    if (lecture.ok) collections.push(lecture.collection);
    else erreurs.push(...lecture.erreurs);
  }
  if (erreurs.length > 0) throw new Error(erreurs.join("\n"));
  return collections;
}

// Les slugs et identifiants sont déjà limités à [a-z0-9-] par lireCollection ; on échappe quand même.
const texte = (valeur) => `'${String(valeur).replaceAll("'", "''")}'`;

/** Une seule requête (tout ou rien) ; elle renvoie ce qui vient d'être publié. null : rien à publier. */
export function sqlPublication(collections) {
  if (collections.length === 0) return null;
  const lignesCollections = collections.map((c) => `(${texte(c.slug)})`);
  const lignesCartes = collections.flatMap((c) =>
    c.cartes.map(
      (carte) =>
        `(${texte(idCarte(c.slug, carte.numero))}, ${texte(c.slug)}, ${carte.numero})`,
    ),
  );
  return `with nouvelles_collections as (
  insert into gatcha.collections (slug) values
    ${lignesCollections.join(",\n    ")}
  on conflict (slug) do nothing
  returning slug
), nouvelles_cartes as (
  insert into gatcha.cartes (id, collection, numero) values
    ${lignesCartes.join(",\n    ")}
  on conflict (id) do nothing
  returning id
)
select 'collection' as sorte, slug as id from nouvelles_collections
union all
select 'carte', id from nouvelles_cartes
order by sorte desc, id;
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  lireCollections()
    .then((collections) => {
      const sql = sqlPublication(collections);
      if (sql) process.stdout.write(sql);
    })
    .catch((erreur) => {
      console.error(`✗ ${erreur.message}`);
      process.exit(1);
    });
}
