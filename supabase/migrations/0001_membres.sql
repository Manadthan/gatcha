-- Étape 2 (DESIGN §4, ADR-03) : schéma isolé `gatcha` dans le projet Supabase partagé avec mon-site-sdlc et
-- sega-db. Cette migration n'écrit rien hors de ce schéma.

create schema if not exists gatcha;

-- ADR-03 : les comptes sont partagés entre les trois sites. Un compte n'a accès à Gatcha que si son jeton porte
-- « gatcha » dans app_metadata.sites, liste que seul le serveur peut modifier (clé secrète).
create function gatcha.a_acces()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' -> 'sites') ? 'gatcha', false);
$$;

create type gatcha.role_membre as enum ('proprietaire', 'ami');

-- Membres : le propriétaire (tâche GitHub « Propriétaire ») et les amis invités (étape 6). Aucune écriture depuis
-- le site : le serveur seul, avec la clé secrète.
create table gatcha.membres (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Même règle que nintendo-db : lettres, chiffres et tirets.
  pseudo text not null check (pseudo ~ '^[A-Za-z0-9-]{3,20}$'),
  role gatcha.role_membre not null default 'ami',
  cree_le timestamptz not null default now()
);

-- Pseudo unique sans distinction de majuscules.
create unique index membres_pseudo_unique on gatcha.membres (lower(pseudo));

-- security definer : lit membres sans repasser par sa RLS (qui l'appelle).
create function gatcha.est_proprietaire()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select gatcha.a_acces() and exists (
    select 1
    from gatcha.membres
    where user_id = (select auth.uid()) and role = 'proprietaire'
  );
$$;

alter table gatcha.membres enable row level security;

create policy "Un membre lit sa ligne, le propriétaire toutes"
  on gatcha.membres
  for select
  to authenticated
  using (
    (select gatcha.a_acces())
    and (user_id = (select auth.uid()) or (select gatcha.est_proprietaire()))
  );

-- Pas d'accès anonyme au schéma : sans session, rien.
grant usage on schema gatcha to authenticated, service_role;
grant select on gatcha.membres to authenticated;
grant all on gatcha.membres to service_role;

revoke execute on function gatcha.a_acces() from public;
revoke execute on function gatcha.est_proprietaire() from public;
grant execute on function gatcha.a_acces() to authenticated, service_role;
grant execute on function gatcha.est_proprietaire() to authenticated, service_role;
