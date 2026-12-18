-- Étape 3 (migration 0002, ADR-01) : collections et cartes publiées lisibles par les membres qui ont l'accès
-- « gatcha », par personne d'autre ; aucune écriture depuis le site ; identifiants de cartes cohérents.
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into gatcha.collections (slug, publiee_le) values ('minish-cap', '2026-12-18 10:00+01');
insert into gatcha.cartes (id, collection, numero) values
  ('minish-cap-01', 'minish-cap', 1),
  ('minish-cap-02', 'minish-cap', 2);

-- Règles des tables (en administrateur).
select throws_ok(
  $$insert into gatcha.collections (slug) values ('Minish Cap')$$,
  '23514', null, 'un slug hors minuscules, chiffres et tirets est refusé'
);
select throws_ok(
  $$insert into gatcha.cartes (id, collection, numero) values ('minish-cap-3', 'minish-cap', 3)$$,
  '23514', null, 'l''identifiant d''une carte est {slug}-{numéro sur 2 chiffres}'
);
select throws_ok(
  $$insert into gatcha.cartes (id, collection, numero) values ('minish-cap-00', 'minish-cap', 0)$$,
  '23514', null, 'un numéro hors 1 à 99 est refusé'
);
select throws_ok(
  $$insert into gatcha.cartes (id, collection, numero) values ('zelda-01', 'zelda', 1)$$,
  '23503', null, 'une carte appartient à une collection publiée'
);
select is(
  (select bool_and(relrowsecurity) from pg_class
    where oid in ('gatcha.collections'::regclass, 'gatcha.cartes'::regclass)),
  true, 'RLS activée sur collections et cartes'
);

-- Sans session : aucun accès.
set local role anon;
select throws_ok($$select * from gatcha.cartes$$, '42501', null, 'sans session, cartes est illisible');
reset role;

-- Un jeton sans « gatcha » : rien.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated", "app_metadata": {"sites": ["mon-site-sdlc"]}}';
select is_empty($$select * from gatcha.collections$$, 'un jeton sans « gatcha » ne lit aucune collection');
select is_empty($$select * from gatcha.cartes$$, 'un jeton sans « gatcha » ne lit aucune carte');

-- Un membre (ami ou propriétaire) : lecture de tout, écriture de rien.
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated", "app_metadata": {"sites": ["gatcha"]}}';
select results_eq(
  $$select slug, publiee_le from gatcha.collections$$,
  $$values ('minish-cap'::text, '2026-12-18 10:00+01'::timestamptz)$$,
  'un membre lit les collections publiées et leur date'
);
select results_eq(
  $$select id from gatcha.cartes order by numero$$,
  $$values ('minish-cap-01'), ('minish-cap-02')$$,
  'un membre lit les cartes publiées'
);
select throws_ok(
  $$insert into gatcha.collections (slug) values ('dbz-13')$$,
  '42501', null, 'un membre ne publie pas de collection'
);
select throws_ok(
  $$insert into gatcha.cartes (id, collection, numero) values ('minish-cap-03', 'minish-cap', 3)$$,
  '42501', null, 'un membre n''ajoute pas de carte'
);
select throws_ok(
  $$update gatcha.cartes set numero = 9 where id = 'minish-cap-01'$$,
  '42501', null, 'un membre ne renumérote pas une carte'
);
select throws_ok(
  $$delete from gatcha.cartes where id = 'minish-cap-01'$$,
  '42501', null, 'un membre ne supprime pas une carte'
);
reset role;

select * from finish();
rollback;
