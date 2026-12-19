-- Migration 0004 (SPEC v1.2, DESIGN v1.3 ADR-04) : le propriétaire tire sans limite par jour, jamais deux fois la même
-- carte ; les amis gardent une carte par jour ; personne n'écrit hors_quota soi-même.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'proprio@test.local'),
  ('00000000-0000-0000-0000-0000000000d2', 'ami-illimite@test.local');
insert into gatcha.membres (user_id, pseudo, role) values
  ('00000000-0000-0000-0000-0000000000d1', 'Ill-Patron', 'proprietaire'),
  ('00000000-0000-0000-0000-0000000000d2', 'Ill-Lea', 'ami');
insert into gatcha.collections (slug) values ('essai-illimite');
insert into gatcha.cartes (id, collection, numero) values
  ('essai-illimite-01', 'essai-illimite', 1),
  ('essai-illimite-02', 'essai-illimite', 2),
  ('essai-illimite-03', 'essai-illimite', 3);

-- Propriétaire : trois tirages le même jour, trois cartes différentes, toutes nouvelles.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d1", "role": "authenticated", "app_metadata": {"sites": ["gatcha"]}}';
select ok((select nouvelle from gatcha.tirer('essai-illimite')), 'propriétaire : 1er tirage');
select ok((select nouvelle from gatcha.tirer('essai-illimite')), 'propriétaire : 2e tirage le même jour');
select ok((select nouvelle from gatcha.tirer('essai-illimite')), 'propriétaire : 3e tirage le même jour');
select is(
  (select count(distinct carte_id)::int from gatcha.tirages),
  3, 'trois cartes différentes : jamais de doublon'
);
select throws_ok(
  $$select * from gatcha.tirer('essai-illimite')$$,
  'P0001', null, 'propriétaire : collection complète refusée'
);
select ok(
  (select bool_and(hors_quota) from gatcha.tirages),
  'les tirages du propriétaire sont hors quota'
);

-- Ami : toujours une carte par jour.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000d2", "role": "authenticated", "app_metadata": {"sites": ["gatcha"]}}';
select ok((select nouvelle from gatcha.tirer('essai-illimite')), 'ami : 1er tirage');
select ok(
  (select not nouvelle from gatcha.tirer('essai-illimite')),
  'ami : 2e appui le même jour, pas de nouvelle carte'
);
select throws_ok(
  $$update gatcha.tirages set hors_quota = true$$,
  '42501', null, 'un ami ne peut pas se mettre hors quota'
);
reset role;

-- Index partiel : deux tirages du même jour restent refusés hors exception.
select throws_ok(
  $$insert into gatcha.tirages (user_id, carte_id, jour) values ('00000000-0000-0000-0000-0000000000d2', 'essai-illimite-03', (now() at time zone 'Europe/Paris')::date)$$,
  '23505', null, 'ami : jamais deux cartes le même jour'
);

select * from finish();
rollback;
