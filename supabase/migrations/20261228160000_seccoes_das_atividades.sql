-- Secções da página de cada atividade: a direção escolhe os separadores, o nome
-- e a ordem. Há secções que mostram dados já geridos noutro sítio do painel
-- (agenda, resultados…), para nada ser escrito duas vezes, e secções próprias
-- com uma lista escrita à mão (pessoas, livros, lista simples).

create table public.activity_sections (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities (id) on delete cascade,
  kind text not null check (kind in (
    'resultados', 'agenda', 'noticias', 'equipas', 'responsaveis', 'horarios',
    'classificacao', 'pessoas', 'livros', 'lista'
  )),
  title text not null check (char_length(btrim(title)) between 1 and 40),
  is_visible boolean not null default true,
  -- Só no separador da classificação: o lugar do clube, escrito à mão.
  league_name text check (char_length(league_name) <= 150),
  league_position smallint check (league_position between 1 and 99),
  league_points smallint check (league_points between 0 and 999),
  league_played smallint check (league_played between 0 and 99),
  league_url text check (league_url ~ '^https://' and char_length(league_url) <= 500),
  league_updated_on date,
  sort_order integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.activity_sections is 'Separadores da página de cada atividade.';

create index activity_sections_activity_idx
  on public.activity_sections (activity_id, sort_order);
-- As secções sem lista própria só podem existir uma vez por atividade.
create unique index activity_sections_automaticas_idx
  on public.activity_sections (activity_id, kind)
  where kind not in ('pessoas', 'livros', 'lista');

create table public.activity_section_items (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.activity_sections (id) on delete cascade,
  -- Nome da pessoa, título do livro ou da peça.
  title text not null check (char_length(btrim(title)) between 1 and 200),
  -- Função, autor ou descrição curta.
  detail text check (char_length(detail) <= 300),
  -- Texto livre: "2025", "Dezembro de 2026".
  date_label text check (char_length(date_label) <= 60),
  rating numeric(3, 1) check (rating between 0 and 10),
  -- O próximo livro a ler.
  is_next boolean not null default false,
  -- Só aparece no site quando é verdadeiro. Nas pessoas exige autorização (RGPD).
  is_public boolean not null default false,
  sort_order integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.activity_section_items is
  'Elementos das secções próprias: jogadores, membros, peças, livros.';

create index activity_section_items_section_idx
  on public.activity_section_items (section_id, sort_order);

-- Autoria, histórico e permissões, como nas outras tabelas de conteúdo.
do $$
declare
  t text;
begin
  foreach t in array array['activity_sections', 'activity_section_items'] loop
    execute format('create index %I on public.%I (created_by)', t || '_created_by_idx', t);
    execute format('create index %I on public.%I (updated_by)', t || '_updated_by_idx', t);
    execute format(
      'create trigger %I before insert or update on public.%I
         for each row execute function private.set_authorship()', t || '_set_authorship', t);
    execute format(
      'create trigger %I after insert or update or delete on public.%I
         for each row execute function private.audit_row_change()', t || '_audit', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated
         with check ((select private.has_min_role(''direcao'')))', t || ': criar (direção)', t);
    execute format(
      'create policy %I on public.%I for update to authenticated
         using ((select private.has_min_role(''direcao'')))
         with check ((select private.has_min_role(''direcao'')))', t || ': editar (direção)', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated
         using ((select private.has_min_role(''direcao'')))', t || ': eliminar (direção)', t);
  end loop;
end;
$$;

create policy "activity_sections: leitura (público ou equipa)"
  on public.activity_sections for select to anon, authenticated
  using (
    (is_visible and exists (
      select 1 from public.activities a
      where a.id = activity_id and a.status = 'published' and a.published_at <= now()
    ))
    or (select private.has_min_role('editor'))
  );

create policy "activity_section_items: leitura (público ou equipa)"
  on public.activity_section_items for select to anon, authenticated
  using (
    (is_public and exists (
      select 1
      from public.activity_sections s
      join public.activities a on a.id = s.activity_id
      where s.id = section_id and s.is_visible
        and a.status = 'published' and a.published_at <= now()
    ))
    or (select private.has_min_role('editor'))
  );

-- Cada atividade nova começa com as secções que a página já mostrava. As que
-- não têm conteúdo não aparecem no site.
create or replace function private.add_default_activity_sections()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.activity_sections (activity_id, kind, title, sort_order)
  values
    (new.id, 'resultados', 'Resultados', 10),
    (new.id, 'agenda', 'Agenda', 20),
    (new.id, 'noticias', 'Notícias', 30),
    (new.id, 'equipas', 'Equipas', 40),
    (new.id, 'responsaveis', 'Responsáveis', 50),
    (new.id, 'horarios', 'Horários', 60);
  return null;
end;
$$;
revoke all on function private.add_default_activity_sections() from public, anon, authenticated;

create trigger activities_default_sections
  after insert on public.activities
  for each row execute function private.add_default_activity_sections();

insert into public.activity_sections (activity_id, kind, title, sort_order)
select a.id, s.kind, s.title, s.sort_order
from public.activities a
cross join (values
  ('resultados', 'Resultados', 10),
  ('agenda', 'Agenda', 20),
  ('noticias', 'Notícias', 30),
  ('equipas', 'Equipas', 40),
  ('responsaveis', 'Responsáveis', 50),
  ('horarios', 'Horários', 60)
) as s (kind, title, sort_order);
