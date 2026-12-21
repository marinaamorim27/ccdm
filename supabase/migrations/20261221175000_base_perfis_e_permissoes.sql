-- =============================================================================
-- CCDM — Base: funções (roles), perfis e utilitários de permissões
-- =============================================================================
-- Modelo de permissões (ver docs/01-auditoria-e-proposta.md, secção 2.6):
--   editor  (10): cria, edita e publica notícias, eventos, galerias, horários e resultados
--   direcao (20): + modalidades, equipas, páginas, contactos, mensagens, histórico
--   admin   (30): + utilizadores e funções (exige sessão com verificação em dois passos)
--
-- As funções auxiliares vivem no esquema `private`, que NÃO está exposto pela
-- API do Supabase, por isso não podem ser chamadas diretamente pelo browser.
-- =============================================================================

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Funções da direção
-- -----------------------------------------------------------------------------
create table public.roles (
  key text primary key check (key in ('editor', 'direcao', 'admin')),
  label text not null,
  rank smallint not null unique check (rank > 0)
);

comment on table public.roles is 'Funções de acesso à área de gestão.';

insert into public.roles (key, label, rank) values
  ('editor', 'Editor', 10),
  ('direcao', 'Direção', 20),
  ('admin', 'Administrador', 30);

-- -----------------------------------------------------------------------------
-- Perfis (1:1 com auth.users)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  role text not null default 'editor' references public.roles (key),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Utilizadores da área de gestão e respetiva função.';

create index profiles_role_idx on public.profiles (role);

-- -----------------------------------------------------------------------------
-- Funções auxiliares de autorização
-- -----------------------------------------------------------------------------

-- Nível da função do utilizador atual (0 = sem acesso / inativo / anónimo).
-- SECURITY DEFINER para ler profiles sem recursão de RLS; só usa auth.uid().
create or replace function private.current_role_rank()
returns smallint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select r.rank
      from public.profiles p
      join public.roles r on r.key = p.role
      where p.id = (select auth.uid()) and p.is_active
    ),
    0
  )::smallint;
$$;

create or replace function private.has_min_role(min_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.current_role_rank() >= coalesce(
    (select r.rank from public.roles r where r.key = min_role),
    32767
  );
$$;

-- Sessão com verificação em dois passos concluída (Authenticator Assurance Level 2).
create or replace function private.is_aal2()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2';
$$;

-- Administrador ativo E com verificação em dois passos nesta sessão.
create or replace function private.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select private.has_min_role('admin') and private.is_aal2();
$$;

-- Ligações executadas com privilégios elevados (migrações, chave secreta do servidor).
create or replace function private.is_privileged_session()
returns boolean
language sql
stable
set search_path = ''
as $$
  select current_user in ('postgres', 'service_role', 'supabase_admin');
$$;

revoke all on all functions in schema private from public;
grant execute on function private.current_role_rank() to anon, authenticated, service_role;
grant execute on function private.has_min_role(text) to anon, authenticated, service_role;
grant execute on function private.is_aal2() to anon, authenticated, service_role;
grant execute on function private.is_admin() to anon, authenticated, service_role;
grant execute on function private.is_privileged_session() to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Utilitários genéricos de triggers
-- -----------------------------------------------------------------------------

-- Atualiza updated_at automaticamente.
create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function private.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Criação automática do perfil quando um utilizador é convidado/criado
-- -----------------------------------------------------------------------------
-- Todos os perfis novos nascem como "editor". Se app_metadata.role já existir
-- no momento da criação (só possível com a chave secreta), é respeitado; mas o
-- Auth grava o app_metadata depois de inserir o utilizador, por isso o convite
-- define a função no perfil logo a seguir, com a chave secreta. Nunca se usa
-- user_metadata, que é editável pelo próprio utilizador.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text := new.raw_app_meta_data ->> 'role';
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    left(coalesce(new.raw_app_meta_data ->> 'full_name', ''), 120),
    case
      when requested_role in (select key from public.roles) then requested_role
      else 'editor'
    end
  );
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- -----------------------------------------------------------------------------
-- Proteção das alterações de função e estado
-- -----------------------------------------------------------------------------
-- Regras (aplicadas na base de dados, não só na interface):
--   * Só um administrador com verificação em dois passos muda função/estado.
--   * Ninguém muda a própria função nem se desativa a si próprio.
--   * Tem de existir sempre pelo menos um administrador ativo.
-- SECURITY INVOKER de propósito: dentro de uma função SECURITY DEFINER o
-- current_user seria sempre o dono (postgres) e is_privileged_session()
-- daria sempre verdadeiro.
create or replace function private.guard_profile_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.id is distinct from old.id or new.created_at is distinct from old.created_at then
    raise exception 'Não é permitido alterar o identificador do perfil.'
      using errcode = '42501';
  end if;

  if new.role is distinct from old.role or new.is_active is distinct from old.is_active then
    if not private.is_privileged_session() then
      if not private.is_admin() then
        raise exception 'Apenas administradores podem alterar funções ou o estado de utilizadores.'
          using errcode = '42501';
      end if;
      if new.id = (select auth.uid()) then
        raise exception 'Não pode alterar a sua própria função ou estado.'
          using errcode = '42501';
      end if;
    end if;

    if old.role = 'admin' and old.is_active
       and (new.role <> 'admin' or not new.is_active)
       and not exists (
         select 1 from public.profiles p
         where p.role = 'admin' and p.is_active and p.id <> old.id
       ) then
      raise exception 'Tem de existir pelo menos um administrador ativo.'
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.guard_profile_update() from public, anon;
grant execute on function private.guard_profile_update() to authenticated, service_role;

create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function private.guard_profile_update();

-- -----------------------------------------------------------------------------
-- RLS e permissões explícitas (desde 30/10/2026 o Supabase não expõe
-- automaticamente tabelas novas; as permissões são declaradas aqui).
-- -----------------------------------------------------------------------------
alter table public.roles enable row level security;
alter table public.profiles enable row level security;

revoke all on public.roles, public.profiles from anon, authenticated;
grant select on public.roles to authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, role, is_active) on public.profiles to authenticated;
grant all on public.roles, public.profiles to service_role;

create policy "roles: leitura pela equipa"
  on public.roles for select
  to authenticated
  using ((select private.has_min_role('editor')));

-- A equipa vê os nomes uns dos outros (autoria, histórico); cada utilizador
-- vê sempre o seu próprio perfil, mesmo que inativo.
create policy "profiles: leitura pela equipa ou o próprio"
  on public.profiles for select
  to authenticated
  using (
    id = (select auth.uid())
    or (select private.has_min_role('editor'))
  );

-- Cada um edita o seu nome; administradores editam todos. Função e estado são
-- ainda protegidos pelo trigger profiles_guard_update.
create policy "profiles: atualização pelo próprio ou administrador"
  on public.profiles for update
  to authenticated
  using (
    (id = (select auth.uid()) and (select private.has_min_role('editor')))
    or (select private.is_admin())
  )
  with check (
    (id = (select auth.uid()) and (select private.has_min_role('editor')))
    or (select private.is_admin())
  );

-- Sem políticas de INSERT/DELETE: perfis são criados pelo trigger e apagados
-- com o utilizador (on delete cascade), através do servidor.
