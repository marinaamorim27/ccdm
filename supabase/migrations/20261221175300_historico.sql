-- =============================================================================
-- CCDM — Histórico de alterações (audit_logs)
-- =============================================================================
-- Escrito exclusivamente por triggers. Nenhum utilizador (nem administrador)
-- pode inserir, alterar ou apagar registos através da API.
-- =============================================================================

create type public.audit_action as enum (
  'insert', 'update', 'delete', 'publish', 'unpublish', 'role_change'
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_role text,
  action public.audit_action not null,
  table_name text not null,
  record_id text not null,
  record_label text,
  changes jsonb not null default '{}',
  created_at timestamptz not null default now()
);

comment on table public.audit_logs is
  'Histórico: quem alterou o quê e quando. Só escrito por triggers.';

create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index audit_logs_record_idx on public.audit_logs (table_name, record_id, created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id, created_at desc);

alter table public.audit_logs enable row level security;
revoke all on public.audit_logs from anon, authenticated;
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;

create policy "audit_logs: leitura (direção)"
  on public.audit_logs for select to authenticated
  using ((select private.has_min_role('direcao')));

-- -----------------------------------------------------------------------------
-- Trigger genérico
-- -----------------------------------------------------------------------------
-- Campos que não são copiados para o histórico:
--   * texto rico longo (só se regista que mudou);
--   * dados pessoais das mensagens do formulário (RGPD).
create or replace function private.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_row jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  new_row jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  row_data jsonb := coalesce(new_row, old_row);
  summarized text[] := array['body', 'info_for_guardians'];
  hidden text[] := array['message', 'email', 'phone', 'ip_hash', 'user_agent', 'name'];
  ignored text[] := array['updated_at', 'updated_by', 'created_at', 'created_by'];
  diff jsonb := '{}';
  key text;
  op public.audit_action;
  actor uuid := (select auth.uid());
begin
  if tg_op = 'INSERT' then
    op := 'insert';
  elsif tg_op = 'DELETE' then
    op := 'delete';
  else
    op := 'update';
  end if;

  if tg_op = 'UPDATE' then
    for key in select jsonb_object_keys(new_row) loop
      continue when key = any (ignored);
      if new_row -> key is distinct from old_row -> key then
        if key = any (summarized) then
          diff := diff || jsonb_build_object(key, 'alterado');
        elsif tg_table_name = 'contact_messages' and key = any (hidden) then
          diff := diff || jsonb_build_object(key, 'alterado');
        else
          diff := diff || jsonb_build_object(
            key, jsonb_build_object('antes', old_row -> key, 'depois', new_row -> key)
          );
        end if;
      end if;
    end loop;

    -- Sem alterações relevantes (ex.: só updated_at): não registar.
    if diff = '{}' then
      return null;
    end if;

    if row_data ? 'status' and old_row ->> 'status' is distinct from new_row ->> 'status' then
      if new_row ->> 'status' = 'published' then
        op := 'publish';
      elsif old_row ->> 'status' = 'published' then
        op := 'unpublish';
      end if;
    end if;

    if tg_table_name = 'profiles' and (diff ? 'role' or diff ? 'is_active') then
      op := 'role_change';
    end if;
  else
    diff := row_data - ignored - summarized;
    if tg_table_name = 'contact_messages' then
      diff := diff - hidden;
    end if;
  end if;

  insert into public.audit_logs (actor_id, actor_role, action, table_name, record_id, record_label, changes)
  values (
    actor,
    (select p.role from public.profiles p where p.id = actor),
    op,
    tg_table_name,
    coalesce(
      row_data ->> 'id',
      concat_ws(':', row_data ->> 'gallery_id', row_data ->> 'media_id')
    ),
    case
      when tg_table_name = 'contact_messages' then 'Mensagem (' || (row_data ->> 'subject') || ')'
      else left(
        coalesce(
          row_data ->> 'title', row_data ->> 'name', row_data ->> 'label',
          row_data ->> 'full_name', row_data ->> 'key', row_data ->> 'storage_path'
        ),
        200
      )
    end,
    diff
  );

  return null;
end;
$$;

revoke all on function private.audit_row_change() from public, anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'media', 'locations', 'people', 'board_members', 'activities',
    'activity_staff', 'programs', 'teams', 'schedules', 'news', 'events', 'results',
    'galleries', 'gallery_items', 'pages', 'contact_information', 'contact_messages'
  ] loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I
         for each row execute function private.audit_row_change()',
      t || '_audit', t
    );
  end loop;
end;
$$;
