-- Tirage sans limite par jour pour le propriétaire (choix du 19/12, SPEC v1.2, DESIGN v1.3 ADR-04), pour tester le
-- site. Les amis gardent une carte par jour ; personne n'a jamais deux fois la même carte (clé (user_id, carte_id)).

-- Tirages du propriétaire : hors du « une carte par jour ». Écrit par tirer() seulement (aucune écriture directe).
alter table gatcha.tirages add column hors_quota boolean not null default false;

alter table gatcha.tirages drop constraint tirages_user_id_jour_key;
create unique index tirages_un_par_jour on gatcha.tirages (user_id, jour) where not hors_quota;

-- Même fonction que 0003, avec l'exception du propriétaire : pas de « déjà tiré aujourd'hui », tirage hors_quota.
create or replace function gatcha.tirer(collection text)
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
  illimite boolean;
  choisie text;
begin
  if membre is null
    or not gatcha.a_acces()
    or not exists (select 1 from gatcha.membres m where m.user_id = membre) then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  illimite := exists (
    select 1 from gatcha.membres m where m.user_id = membre and m.role = 'proprietaire'
  );

  if not illimite then
    select t.carte_id into choisie
    from gatcha.tirages t
    where t.user_id = membre and t.jour = aujourd_hui and not t.hors_quota;
    if found then
      return query select choisie, false;
      return;
    end if;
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

  insert into gatcha.tirages (user_id, carte_id, jour, hors_quota)
  values (membre, choisie, aujourd_hui, illimite)
  on conflict do nothing;
  if found then
    return query select choisie, true;
    return;
  end if;

  -- Propriétaire : un appel simultané a tiré la même carte ; il suffit de retirer.
  if illimite then
    raise exception 'Tirage simultané : réessaie.' using errcode = '40001';
  end if;

  -- Ami : un appel simultané a tiré avant celui-ci ; sa carte est la carte du jour.
  return query
    select t.carte_id, false
    from gatcha.tirages t
    where t.user_id = membre and t.jour = aujourd_hui and not t.hors_quota;
end;
$$;
