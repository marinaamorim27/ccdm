begin;
select no_plan();
\ir _setup.sql.inc

insert into public.activities (id, slug, name, category, status, published_at) values
  ('a6000000-0000-0000-0000-000000000001', 'seccoes-publicada', 'Publicada', 'desporto', 'published', now() - interval '1 day'),
  ('a6000000-0000-0000-0000-000000000002', 'seccoes-rascunho', 'Rascunho', 'desporto', 'draft', null);

select is(
  (select count(*)::int from public.activity_sections where activity_id = 'a6000000-0000-0000-0000-000000000001'),
  6, 'uma atividade nova começa com os seis separadores automáticos'
);

insert into public.activity_sections (id, activity_id, kind, title, is_visible) values
  ('b6000000-0000-0000-0000-000000000001', 'a6000000-0000-0000-0000-000000000001', 'pessoas', 'Jogadores', true),
  ('b6000000-0000-0000-0000-000000000002', 'a6000000-0000-0000-0000-000000000001', 'pessoas', 'Escondido', false),
  ('b6000000-0000-0000-0000-000000000003', 'a6000000-0000-0000-0000-000000000002', 'pessoas', 'De rascunho', true);
insert into public.activity_section_items (section_id, title, is_public) values
  ('b6000000-0000-0000-0000-000000000001', 'Autorizada', true),
  ('b6000000-0000-0000-0000-000000000001', 'Por autorizar', default),
  ('b6000000-0000-0000-0000-000000000002', 'Em separador escondido', true),
  ('b6000000-0000-0000-0000-000000000003', 'Em rascunho', true);

select throws_ok(
  $$insert into public.activity_sections (activity_id, kind, title)
    values ('a6000000-0000-0000-0000-000000000001', 'agenda', 'Outra agenda')$$,
  '23505', null, 'os separadores automáticos não se repetem'
);
select throws_ok(
  $$insert into public.activity_section_items (section_id, title, rating)
    values ('b6000000-0000-0000-0000-000000000001', 'Nota errada', 11)$$,
  '23514', null, 'a nota vai até 10'
);

set local role anon;
select pg_temp.anonimo();
select is(
  (select count(*)::int from public.activity_sections where title in ('Jogadores', 'Escondido', 'De rascunho')
    and activity_id::text like 'a6000000%'),
  1, 'o público só vê separadores visíveis de atividades publicadas'
);
select results_eq(
  $$select title from public.activity_section_items where section_id::text like 'b6000000%'$$,
  array['Autorizada'], 'o público só vê quem autorizou, em separadores visíveis'
);
select throws_ok(
  $$insert into public.activity_section_items (section_id, title)
    values ('b6000000-0000-0000-0000-000000000001', 'Intruso')$$,
  '42501', null, 'o público não escreve'
);
reset role;

set local role authenticated;
select pg_temp.como('editor');
select is(
  (select count(*)::int from public.activity_section_items where section_id::text like 'b6000000%'),
  4, 'o editor lê tudo'
);
select throws_ok(
  $$insert into public.activity_sections (activity_id, kind, title)
    values ('a6000000-0000-0000-0000-000000000001', 'lista', 'Do editor')$$,
  '42501', null, 'o editor não cria separadores'
);
select is_empty(
  $$update public.activity_section_items set is_public = true
    where section_id = 'b6000000-0000-0000-0000-000000000001' returning id$$,
  'o editor não autoriza ninguém'
);

select pg_temp.como('direcao');
select lives_ok(
  $$insert into public.activity_sections (activity_id, kind, title)
    values ('a6000000-0000-0000-0000-000000000001', 'livros', 'Livros')$$,
  'a direção cria separadores'
);
select isnt_empty(
  $$update public.activity_section_items set is_public = true
    where section_id = 'b6000000-0000-0000-0000-000000000001' returning id$$,
  'a direção altera as listas'
);
select lives_ok(
  $$insert into public.activities (slug, name, category) values ('seccoes-da-direcao', 'Da direção', 'cultura')$$,
  'a direção cria uma atividade com os separadores automáticos'
);
reset role;

select * from finish();
rollback;
