begin;
select no_plan();
\ir _setup.sql.inc

-- ---------------------------------------------------------------------------
-- Histórico
-- ---------------------------------------------------------------------------
select pg_temp.como('editor');
set local role authenticated;
insert into public.news (id, slug, title) values
  ('e0000000-0000-0000-0000-000000000001', 'historico', 'Notícia para histórico');
update public.news set status = 'published' where slug = 'historico';
update public.news set status = 'draft' where slug = 'historico';
select is((select count(*)::int from public.audit_logs), 0, 'o editor não lê o histórico');
select throws_ok(
  $$insert into public.audit_logs (action, table_name, record_id) values ('insert', 'news', 'x')$$,
  '42501', null, 'ninguém escreve diretamente no histórico');
reset role;

select results_eq(
  $$select action::text from public.audit_logs
    where table_name = 'news' and record_id = 'e0000000-0000-0000-0000-000000000001'
    order by id$$,
  array['insert', 'publish', 'unpublish'],
  'criação, publicação e retirada ficam registadas'
);
select is(
  (select actor_id from public.audit_logs where record_id = 'e0000000-0000-0000-0000-000000000001' and action = 'publish'),
  pg_temp.id('editor'), 'o histórico regista quem publicou'
);
select is(
  (select actor_role from public.audit_logs where record_id = 'e0000000-0000-0000-0000-000000000001' and action = 'publish'),
  'editor', 'o histórico regista a função de quem publicou'
);
select is(
  (select record_label from public.audit_logs where record_id = 'e0000000-0000-0000-0000-000000000001' and action = 'insert'),
  'Notícia para histórico', 'o histórico identifica o conteúdo'
);

select pg_temp.como('admin', 'aal2');
set local role authenticated;
update public.profiles set role = 'direcao' where id = pg_temp.id('editor2');
select is((select count(*)::int from public.audit_logs
            where action = 'role_change' and record_id = pg_temp.id('editor2')::text), 1,
  'alterações de função ficam registadas e visíveis à administração');
select throws_ok($$delete from public.audit_logs$$, '42501', null,
  'nem o administrador apaga o histórico');
select throws_ok($$update public.audit_logs set action = 'insert'$$, '42501', null,
  'nem o administrador altera o histórico');
reset role;

-- Dados pessoais das mensagens não vão para o histórico (RGPD).
insert into public.contact_messages (id, name, email, phone, message, consent_at, ip_hash)
values ('f0000000-0000-0000-0000-000000000001', 'Maria Teste', 'maria@exemplo.pt', '912000000',
        'Mensagem privada', now(), 'hash');
select pg_temp.como('direcao');
set local role authenticated;
update public.contact_messages set status = 'lido' where id = 'f0000000-0000-0000-0000-000000000001';
reset role;
select is(
  (select count(*)::int from public.audit_logs
   where table_name = 'contact_messages'
     and (changes::text ~ '(Maria Teste|maria@exemplo|912000000|Mensagem privada|hash)'
          or record_label ~ 'Maria')),
  0, 'o histórico não guarda nome, email, telefone nem texto das mensagens'
);
select is(
  (select count(*)::int from public.audit_logs
   where table_name = 'contact_messages' and action = 'update' and changes ? 'status'
     and record_id = 'f0000000-0000-0000-0000-000000000001'),
  1, 'a mudança de estado da mensagem fica registada'
);

-- ---------------------------------------------------------------------------
-- Armazenamento (fotografias)
-- ---------------------------------------------------------------------------
select is((select public from storage.buckets where id = 'media-private'), false,
  'o bucket de rascunhos é privado');
select is((select public from storage.buckets where id = 'media-public'), true,
  'o bucket de imagens publicadas é público');

insert into storage.objects (bucket_id, name, owner_id)
values ('media-private', 'rascunho.webp', pg_temp.id('editor')::text),
       ('media-public', 'publicada.webp', pg_temp.id('editor')::text);

select pg_temp.anonimo();
set local role anon;
select is((select count(*)::int from storage.objects where bucket_id in ('media-private', 'media-public')), 0,
  'o visitante não lista ficheiros de nenhum bucket');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('media-public', 'intrusa.webp')$$,
  '42501', null, 'o visitante não carrega ficheiros');
reset role;

select pg_temp.como('inativo');
set local role authenticated;
select is((select count(*)::int from storage.objects where bucket_id = 'media-private'), 0,
  'um utilizador inativo não vê os rascunhos');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('media-private', 'inativo.webp')$$,
  '42501', null, 'um utilizador inativo não carrega ficheiros');
reset role;

select pg_temp.como('editor2');
set local role authenticated;
select is((select count(*)::int from storage.objects where bucket_id = 'media-private'), 1,
  'a equipa vê os rascunhos');
select lives_ok(
  format($$insert into storage.objects (bucket_id, name, owner_id) values ('media-private', 'nova.webp', %L)$$,
         pg_temp.id('editor2')),
  'um editor carrega fotografias');
-- A eliminação de ficheiros só é possível pela API de Storage: testada em
-- tests/integration/storage.test.ts.
reset role;

select * from finish();
rollback;
