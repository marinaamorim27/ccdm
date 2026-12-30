begin;
select no_plan();
\ir _setup.sql.inc

-- ---------------------------------------------------------------------------
-- Criação de perfis
-- ---------------------------------------------------------------------------
select is(
  (select role from public.profiles where id = pg_temp.id('admin')), 'admin',
  'o convite com app_metadata.role = admin cria um administrador'
);

-- user_metadata é editável pelo utilizador: nunca deve dar permissões.
insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data)
values ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000',
        'authenticated', 'authenticated', 'tentativa@teste.ccdm.invalid', '{}', '{"role":"admin"}');
select is(
  (select role from public.profiles where id = '11111111-1111-1111-1111-111111111111'), 'editor',
  'role em user_metadata é ignorado (fica editor)'
);

insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data)
values ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000',
        'authenticated', 'authenticated', 'invalido@teste.ccdm.invalid', '{"role":"superadmin"}');
select is(
  (select role from public.profiles where id = '22222222-2222-2222-2222-222222222222'), 'editor',
  'uma função inexistente resulta em editor'
);

-- ---------------------------------------------------------------------------
-- Visitante
-- ---------------------------------------------------------------------------
select pg_temp.anonimo();
set local role anon;
select throws_ok('select * from public.profiles', '42501', null, 'visitante não lê perfis');
select throws_ok('select * from public.roles', '42501', null, 'visitante não lê funções');
reset role;

-- ---------------------------------------------------------------------------
-- Editor
-- ---------------------------------------------------------------------------
select pg_temp.como('editor');
set local role authenticated;

select ok((select count(*) from public.profiles) >= 6, 'a equipa vê os nomes dos colegas');

update public.profiles set full_name = 'Editor de Teste' where id = pg_temp.id('editor');
select is(
  (select full_name from public.profiles where id = pg_temp.id('editor')), 'Editor de Teste',
  'o editor altera o seu próprio nome'
);

update public.profiles set full_name = 'Alterado' where id = pg_temp.id('editor2');
select isnt(
  (select full_name from public.profiles where id = pg_temp.id('editor2')), 'Alterado',
  'o editor não altera o perfil de outra pessoa'
);

select throws_ok(
  format('update public.profiles set role = %L where id = %L', 'admin', pg_temp.id('editor')),
  '42501', null, 'o editor não se promove a administrador'
);
select throws_ok(
  format('update public.profiles set is_active = false where id = %L', pg_temp.id('editor')),
  '42501', null, 'o editor não altera o seu estado'
);
select throws_ok(
  format('insert into public.profiles (id, role) values (%L, %L)', gen_random_uuid(), 'admin'),
  '42501', null, 'ninguém cria perfis pela API'
);
reset role;

-- ---------------------------------------------------------------------------
-- Direção
-- ---------------------------------------------------------------------------
select pg_temp.como('direcao', 'aal2');
set local role authenticated;
update public.profiles set role = 'direcao' where id = pg_temp.id('editor');
select is(
  (select role from public.profiles where id = pg_temp.id('editor')), 'editor',
  'a direção não altera funções (0 linhas afetadas)'
);
reset role;

-- ---------------------------------------------------------------------------
-- Administrador
-- ---------------------------------------------------------------------------
select pg_temp.como('admin', 'aal1');
set local role authenticated;
update public.profiles set role = 'direcao' where id = pg_temp.id('editor');
select is(
  (select role from public.profiles where id = pg_temp.id('editor')), 'editor',
  'administrador SEM verificação em dois passos não altera funções'
);
select throws_ok(
  format('update public.profiles set role = %L where id = %L', 'direcao', pg_temp.id('admin')),
  '42501', null, 'administrador SEM verificação em dois passos não altera a própria função'
);
reset role;

select pg_temp.como('admin', 'aal2');
set local role authenticated;
select lives_ok(
  format('update public.profiles set role = %L where id = %L', 'direcao', pg_temp.id('editor2')),
  'administrador com verificação em dois passos promove um editor'
);
select is(
  (select role from public.profiles where id = pg_temp.id('editor2')), 'direcao',
  'a promoção ficou gravada'
);
select throws_ok(
  format('update public.profiles set role = %L where id = %L', 'editor', pg_temp.id('admin')),
  '42501', null, 'o administrador não altera a sua própria função'
);
select throws_ok(
  format('update public.profiles set is_active = false where id = %L', pg_temp.id('admin')),
  '42501', null, 'o administrador não se desativa a si próprio'
);
select lives_ok(
  format('update public.profiles set is_active = false where id = %L', pg_temp.id('admin2')),
  'um administrador desativa outro administrador'
);
reset role;

-- Último administrador ativo
select throws_ok(
  format('update public.profiles set role = %L where id = %L', 'editor', pg_temp.id('admin')),
  '23514', null, 'não é possível ficar sem nenhum administrador ativo'
);

-- ---------------------------------------------------------------------------
-- Utilizador inativo
-- ---------------------------------------------------------------------------
select pg_temp.como('inativo');
set local role authenticated;
select is(
  (select count(*)::int from public.profiles), 1,
  'um utilizador inativo só vê o seu próprio perfil'
);
reset role;

select * from finish();
rollback;
