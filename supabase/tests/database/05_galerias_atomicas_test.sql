begin;
select no_plan();
\ir _setup.sql.inc

-- ---------------------------------------------------------------------------
-- Operações das galerias numa só transação (Fase 7)
-- ---------------------------------------------------------------------------
insert into public.galleries (id, slug, title, created_by) values
  ('a2000000-0000-0000-0000-000000000001', 'galeria-atomica', 'Galeria atómica', pg_temp.id('editor'));
insert into public.media (id, storage_path, mime_type, size_bytes, alt_text) values
  ('c2000000-0000-0000-0000-000000000001', 'atomica-1.webp', 'image/webp', 1000, 'Primeira'),
  ('c2000000-0000-0000-0000-000000000002', 'atomica-2.webp', 'image/webp', 1000, 'Segunda');
insert into public.gallery_items (gallery_id, media_id, position, caption) values
  ('a2000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000001', 10, 'Legenda antiga'),
  ('a2000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000002', 20, null);
update public.galleries set cover_media_id = 'c2000000-0000-0000-0000-000000000001'
  where id = 'a2000000-0000-0000-0000-000000000001';

select function_privs_are(
  'public', 'remove_gallery_item', array['uuid', 'uuid'], 'anon', array[]::text[],
  'um visitante não pode retirar fotografias'
);
select function_privs_are(
  'public', 'save_gallery_item', array['uuid', 'uuid', 'text', 'text'], 'anon', array[]::text[],
  'um visitante não pode editar fotografias'
);
select is(
  (select prosecdef from pg_proc where proname = 'remove_gallery_item'), false,
  'retirar corre com as permissões de quem chama (RLS aplica-se)'
);
select is(
  (select prosecdef from pg_proc where proname = 'save_gallery_item'), false,
  'editar corre com as permissões de quem chama (RLS aplica-se)'
);

-- Como editor
set local role authenticated;
select pg_temp.como('editor');

select lives_ok(
  $$ select public.save_gallery_item('a2000000-0000-0000-0000-000000000001',
       'c2000000-0000-0000-0000-000000000001', 'Legenda nova', 'Texto novo') $$,
  'o editor grava legenda e texto alternativo'
);
select is(
  (select caption from public.gallery_items where media_id = 'c2000000-0000-0000-0000-000000000001'),
  'Legenda nova', 'a legenda ficou gravada'
);
select is(
  (select alt_text from public.media where id = 'c2000000-0000-0000-0000-000000000001'),
  'Texto novo', 'o texto alternativo ficou gravado'
);

select throws_ok(
  $$ select public.save_gallery_item('a2000000-0000-0000-0000-000000000001',
       'c2000000-0000-0000-0000-000000000001', 'Legenda que não pode ficar', repeat('x', 301)) $$,
  '23514', null, 'um texto alternativo com mais de 300 caracteres é recusado'
);
select is(
  (select caption from public.gallery_items where media_id = 'c2000000-0000-0000-0000-000000000001'),
  'Legenda nova', 'e a legenda também não muda (tudo ou nada)'
);
select lives_ok(
  $$ select public.save_gallery_item('a2000000-0000-0000-0000-000000000001',
       'c2000000-0000-0000-0000-000000000001', 'Legenda nova', '  ') $$,
  'o texto alternativo é opcional'
);
select is(
  (select alt_text from public.media where id = 'c2000000-0000-0000-0000-000000000001'),
  '', 'e fica vazio'
);
select throws_ok(
  $$ select public.save_gallery_item('a2000000-0000-0000-0000-000000000001',
       'c2000000-0000-0000-0000-000000000009', 'x', 'y') $$,
  'P0002', null, 'editar uma fotografia que não está na galeria dá erro'
);

select lives_ok(
  $$ select public.remove_gallery_item('a2000000-0000-0000-0000-000000000001',
       'c2000000-0000-0000-0000-000000000001') $$,
  'o editor retira a fotografia da capa'
);
select is(
  (select cover_media_id from public.galleries where id = 'a2000000-0000-0000-0000-000000000001'),
  null, 'a galeria fica sem capa'
);
select is(
  (select count(*)::int from public.gallery_items where gallery_id = 'a2000000-0000-0000-0000-000000000001'),
  1, 'a fotografia saiu da galeria'
);
select is(
  (select count(*)::int from public.media where id = 'c2000000-0000-0000-0000-000000000001'),
  1, 'mas continua na biblioteca'
);
select throws_ok(
  $$ select public.remove_gallery_item('a2000000-0000-0000-0000-000000000001',
       'c2000000-0000-0000-0000-000000000001') $$,
  'P0002', null, 'retirar outra vez dá erro (já não está)'
);

-- Uma conta desativada: o RLS não deixa ver nem mudar nada.
select pg_temp.como('inativo');
select throws_ok(
  $$ select public.remove_gallery_item('a2000000-0000-0000-0000-000000000001',
       'c2000000-0000-0000-0000-000000000002') $$,
  'P0002', null, 'uma conta desativada não retira fotografias'
);
reset role;
select is(
  (select count(*)::int from public.gallery_items where gallery_id = 'a2000000-0000-0000-0000-000000000001'),
  1, 'a fotografia continua na galeria'
);

select * from finish();
rollback;
