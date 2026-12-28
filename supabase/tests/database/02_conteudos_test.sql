begin;
select no_plan();
\ir _setup.sql.inc

-- Começa sem os dados de exemplo de supabase/seed.sql: estes testes contam
-- linhas. A transação é desfeita no fim, por isso o seed volta a aparecer.
truncate public.media, public.locations, public.people, public.activities, public.programs,
  public.news, public.events, public.galleries, public.pages, public.contact_information
  cascade;

-- Dados de teste (criados com privilégios, como uma migração)
insert into public.news (id, slug, title, status, published_at) values
  ('a0000000-0000-0000-0000-000000000001', 'publicada', 'Notícia publicada', 'published', now() - interval '1 day'),
  ('a0000000-0000-0000-0000-000000000002', 'rascunho', 'Notícia em rascunho', 'draft', null),
  ('a0000000-0000-0000-0000-000000000003', 'agendada', 'Notícia agendada', 'published', now() + interval '1 day'),
  ('a0000000-0000-0000-0000-000000000004', 'arquivada', 'Notícia arquivada', 'archived', now() - interval '9 days');

insert into public.activities (id, slug, name, category, operating_status, status, published_at) values
  ('b0000000-0000-0000-0000-000000000001', 'futebol', 'Futebol', 'desporto', 'ativa', 'published', now() - interval '1 day'),
  ('b0000000-0000-0000-0000-000000000002', 'futsal', 'Futsal', 'desporto', 'planeada', 'draft', null);

insert into public.schedules (activity_id, weekday, start_time, end_time, status, published_at) values
  ('b0000000-0000-0000-0000-000000000001', 2, '19:00', '20:30', 'published', now() - interval '1 day'),
  ('b0000000-0000-0000-0000-000000000002', 3, '19:00', '20:30', 'published', now() - interval '1 day');

insert into public.teams (id, activity_id, name) values
  ('e0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'Seniores');

-- Uma página e um contacto, geridos pela Direção.
insert into public.pages (key, title, status) values ('missao', 'Missão', 'draft');
insert into public.contact_information (kind, label, value, url)
values ('email', 'Secretaria', 'geral@exemplo.pt', 'mailto:geral@exemplo.pt');

-- Um resultado registado pela Direção.
insert into public.results (id, team_id, played_on, score_for, score_against, created_by) values
  ('f0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', '2026-12-01', 2, 1,
   pg_temp.id('direcao'));

-- Uma galeria criada pela Direção.
insert into public.galleries (id, slug, title, created_by) values
  ('a1000000-0000-0000-0000-000000000001', 'galeria-direcao', 'Galeria da direção', pg_temp.id('direcao'));

insert into public.media (id, storage_path, mime_type, size_bytes, alt_text, is_public) values
  ('c0000000-0000-0000-0000-000000000001', 'publica.webp', 'image/webp', 1000, 'Equipa no relvado', true),
  ('c0000000-0000-0000-0000-000000000002', 'privada.webp', 'image/webp', 1000, '', false);

insert into public.people (id, name, is_public) values
  ('d0000000-0000-0000-0000-000000000001', 'Pessoa Autorizada', true),
  ('d0000000-0000-0000-0000-000000000002', 'Pessoa Sem Autorização', false);

insert into public.contact_messages (name, email, message, consent_at)
values ('Visitante', 'visitante@exemplo.pt', 'Olá', now());

-- ---------------------------------------------------------------------------
-- Visitante
-- ---------------------------------------------------------------------------
select pg_temp.anonimo();
set local role anon;

select results_eq(
  'select slug::text from public.news order by slug',
  array['publicada'],
  'o visitante só vê notícias publicadas (não vê rascunhos, agendadas nem arquivadas)'
);
select results_eq(
  'select slug::text from public.activities',
  array['futebol'],
  'o visitante só vê modalidades publicadas'
);
select is(
  (select count(*)::int from public.schedules), 1,
  'horários de uma modalidade não publicada ficam escondidos'
);
select results_eq(
  'select storage_path from public.media', array['publica.webp'],
  'o visitante só vê imagens públicas'
);
select results_eq(
  'select name from public.people', array['Pessoa Autorizada'],
  'o visitante só vê pessoas com autorização'
);
select throws_ok('select * from public.contact_messages', '42501', null,
  'o visitante não lê mensagens do formulário');
select throws_ok(
  $$insert into public.contact_messages (name, email, message, consent_at)
    values ('Spam', 'spam@exemplo.pt', 'x', now())$$,
  '42501', null, 'o visitante não insere mensagens diretamente (só o servidor)');
select throws_ok(
  $$insert into public.news (slug, title) values ('intrusa', 'Intrusa')$$,
  '42501', null, 'o visitante não cria notícias');
select throws_ok(
  $$update public.news set title = 'Alterada'$$,
  '42501', null, 'o visitante não altera notícias');
select throws_ok(
  $$delete from public.news$$,
  '42501', null, 'o visitante não elimina notícias');
reset role;

-- ---------------------------------------------------------------------------
-- Utilizador autenticado mas inativo
-- ---------------------------------------------------------------------------
select pg_temp.como('inativo');
set local role authenticated;
select results_eq(
  'select slug::text from public.news', array['publicada'],
  'um utilizador inativo só vê o mesmo que o público'
);
select throws_ok(
  $$insert into public.news (slug, title) values ('inativo', 'Inativo')$$,
  '42501', null, 'um utilizador inativo não cria conteúdos');
reset role;

-- ---------------------------------------------------------------------------
-- Editor
-- ---------------------------------------------------------------------------
select pg_temp.como('editor');
set local role authenticated;

select is((select count(*)::int from public.news), 4, 'o editor vê rascunhos e agendadas');

insert into public.news (id, slug, title, created_by)
values ('a0000000-0000-0000-0000-000000000010', 'do-editor', 'Notícia do editor', pg_temp.id('admin'));
select is(
  (select created_by from public.news where slug = 'do-editor'), pg_temp.id('editor'),
  'a autoria não pode ser falsificada (created_by = quem criou)'
);
select is(
  (select status::text from public.news where slug = 'do-editor'), 'draft',
  'uma notícia nova começa como rascunho'
);

update public.news set status = 'published' where slug = 'do-editor';
select isnt(
  (select published_at from public.news where slug = 'do-editor'), null,
  'ao publicar, a data de publicação é preenchida'
);
select is(
  (select updated_by from public.news where slug = 'do-editor'), pg_temp.id('editor'),
  'updated_by regista quem alterou'
);

-- Editores publicam (decisão D4) mas não gerem a estrutura institucional.
select throws_ok(
  $$insert into public.activities (slug, name, category) values ('teatro', 'Teatro', 'cultura')$$,
  '42501', null, 'o editor não cria modalidades');
update public.activities set name = 'Alterado' where slug = 'futebol';
select is((select name from public.activities where slug = 'futebol'), 'Futebol',
  'o editor não altera modalidades');
select throws_ok(
  $$insert into public.pages (key, title) values ('historia', 'História')$$,
  '42501', null, 'o editor não cria páginas institucionais');
select is((select count(*)::int from public.contact_messages where email = 'visitante@exemplo.pt'), 0,
  'o editor não vê mensagens do formulário');
update public.pages set title = 'Alterada' where key = 'missao';
select is((select title from public.pages where key = 'missao'), 'Missão',
  'o editor não altera uma página');
select throws_ok(
  $$insert into public.contact_information (kind, label, value) values ('address', 'Sede', 'Rua')$$,
  '42501', null, 'o editor não cria um contacto');
update public.contact_information set value = 'outro@exemplo.pt' where label = 'Secretaria';
select is((select value from public.contact_information where label = 'Secretaria'), 'geral@exemplo.pt',
  'o editor não altera um contacto');
select is((select count(*)::int from public.audit_logs), 0, 'o editor não lê o histórico');

-- Eliminação: só o que criou.
delete from public.news where slug = 'rascunho';
select is((select count(*)::int from public.news where slug = 'rascunho'), 1,
  'o editor não elimina conteúdos de outras pessoas');
delete from public.news where slug = 'do-editor';
select is((select count(*)::int from public.news where slug = 'do-editor'), 0,
  'o editor elimina os conteúdos que criou');

delete from public.results where id = 'f0000000-0000-0000-0000-000000000001';
select is((select count(*)::int from public.results where id = 'f0000000-0000-0000-0000-000000000001'), 1,
  'o editor não elimina um resultado registado por outra pessoa');
delete from public.galleries where id = 'a1000000-0000-0000-0000-000000000001';
select is((select count(*)::int from public.galleries where id = 'a1000000-0000-0000-0000-000000000001'), 1,
  'o editor não elimina uma galeria de outro autor');
select throws_ok(
  $$insert into public.teams (activity_id, name) values ('b0000000-0000-0000-0000-000000000001', 'Juniores')$$,
  '42501', null, 'o editor não cria equipas');

select lives_ok(
  $$insert into public.schedules (activity_id, weekday, start_time, end_time)
    values ('b0000000-0000-0000-0000-000000000001', 4, '18:00', '19:00')$$,
  'o editor cria horários');
select lives_ok(
  $$insert into public.locations (name) values ('Campo de teste')$$,
  'o editor cria locais');
reset role;

-- ---------------------------------------------------------------------------
-- Direção
-- ---------------------------------------------------------------------------
select pg_temp.como('direcao');
set local role authenticated;
select lives_ok(
  $$insert into public.activities (slug, name, category) values ('teatro', 'Teatro', 'cultura')$$,
  'a direção cria modalidades');
delete from public.news where slug = 'rascunho';
select is((select count(*)::int from public.news where slug = 'rascunho'), 0,
  'a direção elimina conteúdos de outras pessoas');
-- Só a mensagem deste teste: a base local pode ter outras (testes e2e).
select is((select count(*)::int from public.contact_messages where email = 'visitante@exemplo.pt'), 1,
  'a direção lê as mensagens do formulário');
select lives_ok(
  $$update public.contact_messages set status = 'lido'$$,
  'a direção marca mensagens como lidas');
select throws_ok(
  $$update public.contact_messages set message = 'Texto alterado'$$,
  '42501', null, 'ninguém altera o texto enviado por um visitante');
reset role;

-- ---------------------------------------------------------------------------
-- Validações
-- ---------------------------------------------------------------------------
select throws_ok(
  $$insert into public.news (slug, title) values ('Slug Inválido!', 'X')$$,
  '23514', null, 'slugs inválidos são recusados');
select throws_ok(
  $$insert into public.events (slug, title, starts_at, ends_at)
    values ('evento', 'Evento', now(), now() - interval '1 hour')$$,
  '23514', null, 'um evento não pode terminar antes de começar');
select lives_ok(
  $$update public.media set is_public = true where storage_path = 'privada.webp'$$,
  'uma imagem pode ficar pública sem texto alternativo');
select throws_ok(
  $$insert into public.schedules (activity_id, weekday, start_time, end_time)
    values ('b0000000-0000-0000-0000-000000000001', 8, '18:00', '19:00')$$,
  '23514', null, 'dia da semana inválido é recusado');
select throws_ok(
  $$insert into public.contact_information (kind, label, value) values ('social', 'Facebook', 'ccdm')$$,
  '23514', null, 'uma rede social exige URL');

-- ---------------------------------------------------------------------------
-- Evento em destaque na página inicial
-- ---------------------------------------------------------------------------
update public.events set is_featured = false where is_featured;
select pg_temp.como('editor');
set local role authenticated;
insert into public.events (slug, title, starts_at, is_featured) values
  ('destaque-a', 'Destaque A', now() + interval '1 day', true);
insert into public.events (slug, title, starts_at, is_featured) values
  ('destaque-b', 'Destaque B', now() + interval '2 days', true);
select results_eq(
  $$select slug::text from public.events where is_featured$$,
  array['destaque-b'], 'ao criar outro evento em destaque, o anterior deixa de estar');
update public.events set is_featured = true where slug = 'destaque-a';
select results_eq(
  $$select slug::text from public.events where is_featured$$,
  array['destaque-a'], 'ao escolher outro evento, só fica esse em destaque');
update public.events set is_featured = false where slug = 'destaque-a';
select is((select count(*)::int from public.events where is_featured), 0,
  'pode não haver nenhum evento em destaque');
reset role;

select * from finish();
rollback;
