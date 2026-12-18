-- Collections publiées (ADR-01, DESIGN §4) : le contenu vit dans le dépôt (collections/{slug}/), la base ne garde
-- que les identifiants publiés et leur date. Écrites seulement par deploy-db.yml (clé de gestion), jamais par le
-- site ; une carte publiée n'est jamais supprimée ni renumérotée (les tirages de l'étape 4 la référenceront).

create table gatcha.collections (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  publiee_le timestamptz not null default now()
);

create table gatcha.cartes (
  id text primary key,
  collection text not null references gatcha.collections (slug),
  numero integer not null check (numero between 1 and 99),
  unique (collection, numero),
  -- Identifiant = {slug}-{numéro sur 2 chiffres} (minish-cap-03).
  check (id = collection || '-' || lpad(numero::text, 2, '0'))
);

alter table gatcha.collections enable row level security;
alter table gatcha.cartes enable row level security;

-- Lecture par les membres qui ont l'accès « gatcha » ; aucune politique d'écriture : le site n'écrit rien.
create policy "membres : lecture des collections publiées" on gatcha.collections
  for select to authenticated
  using ((select gatcha.a_acces()));

create policy "membres : lecture des cartes publiées" on gatcha.cartes
  for select to authenticated
  using ((select gatcha.a_acces()));

grant select on gatcha.collections, gatcha.cartes to authenticated;
grant all on gatcha.collections, gatcha.cartes to service_role;
