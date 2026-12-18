-- Étape 4 (migration 0003, ADR-04) : une carte par jour, jamais de doublon, seulement des cartes publiées, collection
-- complète refusée ; tirer() réservé aux membres qui ont l'accès « gatcha » ; un membre lit ses tirages, n'écrit rien.
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000b1', 'ami@test.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'ami2@test.local'),
  ('00000000-0000-0000-0000-0000000000b3', 'ami3@test.local'),
  ('00000000-0000-0000-0000-0000000000c1', 'sans-ligne@test.local');
insert into gatcha.membres (user_id, pseudo) values
  ('00000000-0000-0000-0000-0000000000b1', 'Tir-Lea'),
  ('00000000-0000-0000-0000-0000000000b2', 'Tir-Tom'),
  ('00000000-0000-0000-0000-0000000000b3', 'Tir-Sam');
-- Deux cartes publiées ; une éventuelle carte 3 du dépôt, pas encore publiée, n'existe pas en base (ADR-01).
insert into gatcha.collections (slug) values ('minish-cap');
insert into gatcha.cartes (id, collection, numero) values
  ('minish-cap-01', 'minish-cap', 1),
  ('minish-cap-02', 'minish-cap', 2);
-- Tom a déjà toute la collection ; Sam a la carte 1 depuis hier.
insert into gatcha.tirages (user_id, carte_id, jour) values
  ('00000000-0000-0000-0000-0000000000b2', 'minish-cap-01', current_date - 3),
  ('00000000-0000-0000-0000-0000000000b2', 'minish-cap-02', current_date - 2),
  ('00000000-0000-0000-0000-0000000000b3', 'minish-cap-01', current_date - 1);

-- Règles de la table (en administrateur).
select throws_ok(
  $$insert into gatcha.tirages (user_id, carte_id, jour) values ('00000000-0000-0000-0000-0000000000b2', 'minish-cap-01', current_date)$$,
  '23505', null, 'jamais deux fois la même carte'
);
select throws_ok(
  $$insert into gatcha.tirages (user_id, carte_id, jour) values ('00000000-0000-0000-0000-0000000000b3', 'minish-cap-02', current_date - 1)$$,
  '23505', null, 'jamais deux cartes le même jour'
);
select is(
  (select relrowsecurity from pg_class where oid = 'gatcha.tirages'::regclass),
  true, 'RLS activée sur tirages'
);

-- Sans session : rien.
set local role anon;
select throws_ok($$select * from gatcha.tirer('minish-cap')$$, '42501', null, 'sans session, pas de tirage');
reset role;

-- Jeton sans « gatcha », puis jeton « gatcha » sans ligne membres : refusés.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "app_metadata": {"sites": ["mon-site-sdlc"]}}';
select throws_ok($$select * from gatcha.tirer('minish-cap')$$, '42501', 'Accès refusé.', 'un jeton sans « gatcha » ne tire pas');
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated", "app_metadata": {"sites": ["gatcha"]}}';
select throws_ok($$select * from gatcha.tirer('minish-cap')$$, '42501', 'Accès refusé.', 'un compte qui n''est pas membre ne tire pas');

-- Léa : premier tirage du jour, puis les appels suivants rendent la même carte.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "app_metadata": {"sites": ["gatcha"]}}';
select throws_ok(
  $$select * from gatcha.tirer('zelda')$$,
  'P0002', null, 'une collection non publiée ne se tire pas'
);
select ok(
  (select nouvelle and carte in ('minish-cap-01', 'minish-cap-02') from gatcha.tirer('minish-cap')),
  'premier tirage : une carte publiée, nouvelle'
);
select is(
  (select carte from gatcha.tirer('minish-cap') where not nouvelle),
  (select carte_id from gatcha.tirages),
  'deuxième appui le même jour : la même carte, pas une nouvelle'
);
select is(
  (select carte from gatcha.tirer('zelda') where not nouvelle),
  (select carte_id from gatcha.tirages),
  'même dans une autre collection : la carte du jour'
);
select is((select count(*)::int from gatcha.tirages), 1, 'une seule carte par jour, et Léa ne lit que ses tirages');
select is(
  (select jour from gatcha.tirages),
  (now() at time zone 'Europe/Paris')::date,
  'jour de tirage : la date de Paris'
);
select throws_ok(
  $$insert into gatcha.tirages (user_id, carte_id, jour) values ('00000000-0000-0000-0000-0000000000b1', 'minish-cap-02', current_date + 1)$$,
  '42501', null, 'un membre n''ajoute pas de tirage lui-même'
);
select throws_ok(
  $$update gatcha.tirages set carte_id = 'minish-cap-02'$$,
  '42501', null, 'un membre ne change pas sa carte'
);
select throws_ok(
  $$delete from gatcha.tirages$$,
  '42501', null, 'un membre ne supprime pas ses tirages'
);

-- Tom a toute la collection : refusé, rien d'enregistré.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b2", "role": "authenticated", "app_metadata": {"sites": ["gatcha"]}}';
select throws_ok(
  $$select * from gatcha.tirer('minish-cap')$$,
  'P0001', 'Collection complète : minish-cap.', 'collection complète : pas de tirage'
);
select is((select count(*)::int from gatcha.tirages), 2, 'Tom garde ses deux cartes, sans tirage de plus');

-- Sam a la carte 1 : il ne peut recevoir que la 2 (jamais de doublon).
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b3", "role": "authenticated", "app_metadata": {"sites": ["gatcha"]}}';
select is(
  (select carte from gatcha.tirer('minish-cap')),
  'minish-cap-02',
  'jamais une carte déjà obtenue'
);
reset role;

select * from finish();
rollback;
