-- Étape 4 (DESIGN §4, ADR-04) : tirages. Une carte par jour de tirage (date de Paris) et jamais deux fois la même
-- carte, garantis par la base. Les membres lisent leurs tirages ; seule gatcha.tirer() écrit.

create table gatcha.tirages (
  user_id uuid not null references gatcha.membres (user_id) on delete cascade,
  -- Une carte publiée n'est jamais supprimée (ADR-01) : pas de cascade.
  carte_id text not null references gatcha.cartes (id),
  jour date not null,
  tire_le timestamptz not null default now(),
  -- Jamais de doublon (US-05).
  primary key (user_id, carte_id),
  -- Une seule carte par jour, même avec deux appels simultanés (US-05).
  unique (user_id, jour)
);

alter table gatcha.tirages enable row level security;

create policy "Un membre lit ses tirages" on gatcha.tirages
  for select to authenticated
  using ((select gatcha.a_acces()) and user_id = (select auth.uid()));

grant select on gatcha.tirages to authenticated;
grant all on gatcha.tirages to service_role;

-- Tirage du jour (ADR-04). security definer : écrit dans tirages, que les membres ne peuvent pas écrire eux-mêmes
-- (impossible de choisir sa carte en appelant l'API). Renvoie la carte du jour et si elle vient d'être tirée ; déjà
-- tirée aujourd'hui (deuxième appui, autre onglet, autre appareil) : la même carte, nouvelle = false.
create function gatcha.tirer(collection text)
returns table (carte text, nouvelle boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  membre uuid := auth.uid();
  -- Jour de tirage : la date du calendrier à Paris, changements d'heure compris.
  aujourd_hui date := (now() at time zone 'Europe/Paris')::date;
  choisie text;
begin
  if membre is null
    or not gatcha.a_acces()
    or not exists (select 1 from gatcha.membres m where m.user_id = membre) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;

  select t.carte_id into choisie
  from gatcha.tirages t
  where t.user_id = membre and t.jour = aujourd_hui;
  if found then
    return query select choisie, false;
    return;
  end if;

  if not exists (select 1 from gatcha.collections c where c.slug = tirer.collection) then
    raise exception 'Collection inconnue ou pas encore publiée : %.', tirer.collection using errcode = 'P0002';
  end if;

  -- Au hasard, parmi les cartes publiées de la collection que le membre n'a pas : toutes ont la même chance.
  select c.id into choisie
  from gatcha.cartes c
  where c.collection = tirer.collection
    and not exists (select 1 from gatcha.tirages t where t.user_id = membre and t.carte_id = c.id)
  order by random()
  limit 1;
  if choisie is null then
    raise exception 'Collection complète : %.', tirer.collection using errcode = 'P0001';
  end if;

  insert into gatcha.tirages (user_id, carte_id, jour)
  values (membre, choisie, aujourd_hui)
  on conflict do nothing;
  if found then
    return query select choisie, true;
    return;
  end if;

  -- Un appel simultané a tiré avant celui-ci : sa carte est la carte du jour.
  return query
    select t.carte_id, false
    from gatcha.tirages t
    where t.user_id = membre and t.jour = aujourd_hui;
end;
$$;

revoke execute on function gatcha.tirer(text) from public;
grant execute on function gatcha.tirer(text) to authenticated;
