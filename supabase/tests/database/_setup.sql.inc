-- Utilitários partilhados pelos testes (incluídos com \ir em cada ficheiro).
-- Tudo é criado dentro da transação do teste e desaparece no ROLLBACK.

create temp table ids (nome text primary key, id uuid not null);
grant select on ids to anon, authenticated;

-- Cria um utilizador como o convite do servidor faria (função em app_metadata).
create function pg_temp.criar_utilizador(p_nome text, p_role text, p_ativo boolean default true)
returns uuid language plpgsql as $$
declare
  novo uuid := gen_random_uuid();
begin
  insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (
    novo, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    p_nome || '@teste.ccdm.invalid',
    case when p_role is null then '{}'::jsonb else jsonb_build_object('role', p_role) end,
    '{}'::jsonb, now(), now()
  );
  if not p_ativo then
    update public.profiles set is_active = false where id = novo;
  end if;
  insert into ids values (p_nome, novo);
  return novo;
end;
$$;

create function pg_temp.id(p_nome text) returns uuid language sql stable as $$
  select id from ids where nome = p_nome;
$$;

-- Define a identidade (claims do JWT) para as instruções seguintes.
create function pg_temp.como(p_nome text, p_aal text default 'aal1') returns void language sql as $$
  select set_config(
    'request.jwt.claims',
    json_build_object('sub', pg_temp.id(p_nome), 'role', 'authenticated', 'aal', p_aal)::text,
    true
  );
$$;

create function pg_temp.anonimo() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"anon"}', true);
$$;

grant execute on all functions in schema pg_temp to anon, authenticated;

select pg_temp.criar_utilizador('admin', 'admin');
select pg_temp.criar_utilizador('admin2', 'admin');
select pg_temp.criar_utilizador('direcao', 'direcao');
select pg_temp.criar_utilizador('editor', 'editor');
select pg_temp.criar_utilizador('editor2', 'editor');
select pg_temp.criar_utilizador('inativo', 'editor', false);
