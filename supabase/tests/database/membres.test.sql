-- Étape 2 (migration 0001, ADR-03) : accès réservé aux jetons qui portent « gatcha » ; un ami ne lit que sa ligne,
-- le propriétaire les lit toutes ; personne n'écrit depuis le site.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'proprietaire@test.local'),
  ('00000000-0000-0000-0000-0000000000b1', 'ami@test.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'ami2@test.local'),
  ('00000000-0000-0000-0000-0000000000c1', 'autre-site@test.local');
insert into gatcha.membres (user_id, pseudo, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'Patron', 'proprietaire'),
  ('00000000-0000-0000-0000-0000000000b1', 'Lea-64', 'ami'),
  ('00000000-0000-0000-0000-0000000000b2', 'Tom', 'ami');

-- Règles de la table (en administrateur).
select throws_ok(
  $$insert into gatcha.membres (user_id, pseudo) values ('00000000-0000-0000-0000-0000000000c1', 'a b')$$,
  '23514', null, 'un pseudo hors lettres, chiffres et tirets est refusé'
);
select throws_ok(
  $$insert into gatcha.membres (user_id, pseudo) values ('00000000-0000-0000-0000-0000000000c1', 'patron')$$,
  '23505', null, 'un pseudo est unique sans distinction de majuscules'
);
select is(
  (select relrowsecurity from pg_class where oid = 'gatcha.membres'::regclass),
  true, 'RLS activée sur membres'
);

-- Sans session : aucun accès au schéma.
set local role anon;
select throws_ok(
  $$select * from gatcha.membres$$,
  '42501', null, 'sans session, membres est illisible'
);
reset role;

-- Un jeton sans « gatcha » (compte d'un autre site, ou ami dont l'accès est retiré) : rien, même sa propre ligne.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "app_metadata": {"sites": ["mon-site-sdlc"]}}';
select ok(not gatcha.a_acces(), 'un jeton sans « gatcha » n''a pas accès');
select is_empty($$select * from gatcha.membres$$, 'un jeton sans « gatcha » ne lit aucun membre, pas même le sien');

-- Le propriétaire avec un jeton sans « gatcha » (avant la tâche « Propriétaire ») : rien non plus.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated", "app_metadata": {}}';
select ok(not gatcha.est_proprietaire(), 'sans « gatcha » dans le jeton, le propriétaire n''est pas reconnu');
select is_empty($$select * from gatcha.membres$$, 'sans « gatcha » dans le jeton, le propriétaire ne lit rien');

-- Un ami.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "app_metadata": {"sites": ["gatcha"]}}';
select ok(gatcha.a_acces(), 'un ami invité a accès');
select ok(not gatcha.est_proprietaire(), 'un ami n''est pas propriétaire');
select results_eq(
  $$select pseudo from gatcha.membres$$,
  $$values ('Lea-64')$$,
  'un ami ne lit que sa ligne'
);
select throws_ok(
  $$update gatcha.membres set role = 'proprietaire' where user_id = '00000000-0000-0000-0000-0000000000b1'$$,
  '42501', null, 'un ami ne se donne pas le rôle de propriétaire'
);

-- Le propriétaire.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated", "app_metadata": {"sites": ["mon-site-sdlc", "sega-db", "gatcha"]}}';
select ok(gatcha.est_proprietaire(), 'le propriétaire est reconnu');
select results_eq(
  $$select pseudo from gatcha.membres order by pseudo$$,
  $$values ('Lea-64'), ('Patron'), ('Tom')$$,
  'le propriétaire lit tous les membres'
);
select throws_ok(
  $$insert into gatcha.membres (user_id, pseudo) values ('00000000-0000-0000-0000-0000000000c1', 'Intrus')$$,
  '42501', null, 'même le propriétaire n''écrit pas depuis le site'
);
select throws_ok(
  $$delete from gatcha.membres where user_id = '00000000-0000-0000-0000-0000000000b2'$$,
  '42501', null, 'personne ne supprime un membre depuis le site'
);
reset role;

select * from finish();
rollback;
