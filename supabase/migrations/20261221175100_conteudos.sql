-- =============================================================================
-- CCDM — Tabelas de conteúdo
-- =============================================================================
-- Convenções:
--   * Conteúdos publicáveis têm `status` (draft | published | archived) e
--     `published_at`. O público só vê status = 'published' e published_at <= now()
--     (permite agendar publicações).
--   * `created_by` / `updated_by` / `updated_at` são preenchidos por trigger e
--     não podem ser falsificados pelo cliente.
--   * Texto rico (`body`) é JSON estruturado do editor, nunca HTML livre.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Tipos
-- -----------------------------------------------------------------------------
create type public.content_status as enum ('draft', 'published', 'archived');
create type public.activity_category as enum ('desporto', 'cultura', 'outro');
create type public.operating_status as enum ('ativa', 'planeada', 'suspensa', 'inativa');
create type public.contact_kind as enum ('email', 'phone', 'address', 'social', 'hours', 'other');
create type public.message_subject as enum ('geral', 'socio', 'parceria', 'atividade');
create type public.message_status as enum ('novo', 'lido', 'respondido', 'arquivado');
create type public.match_venue as enum ('casa', 'fora', 'neutro');

create domain public.slug as text
  check (char_length(value) between 1 and 120 and value ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

create domain public.rich_text as jsonb
  check (jsonb_typeof(value) = 'object' and octet_length(value::text) <= 300000);

-- -----------------------------------------------------------------------------
-- Triggers de autoria e publicação
-- -----------------------------------------------------------------------------
create or replace function private.set_authorship()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    if not private.is_privileged_session() or new.created_by is null then
      new.created_by := (select auth.uid());
    end if;
  else
    new.created_at := old.created_at;
    new.created_by := old.created_by;
  end if;
  new.updated_at := now();
  if not private.is_privileged_session() or new.updated_by is null then
    new.updated_by := (select auth.uid());
  end if;
  return new;
end;
$$;

create or replace function private.set_publication()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

revoke all on function private.set_authorship(), private.set_publication() from public;
grant execute on function private.set_authorship(), private.set_publication()
  to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Biblioteca de imagens
-- -----------------------------------------------------------------------------
create table public.media (
  id uuid primary key default gen_random_uuid(),
  bucket text not null default 'media-private' check (bucket in ('media-private', 'media-public')),
  storage_path text not null check (char_length(storage_path) between 1 and 500),
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/avif')),
  width integer check (width > 0),
  height integer check (height > 0),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 15728640),
  alt_text text not null default '' check (char_length(alt_text) <= 300),
  caption text check (char_length(caption) <= 500),
  credit text check (char_length(credit) <= 150),
  variants jsonb not null default '{}' check (jsonb_typeof(variants) = 'object'),
  is_public boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bucket, storage_path),
  -- Uma imagem pública tem de ter texto alternativo (acessibilidade).
  constraint media_public_requires_alt check (not is_public or char_length(btrim(alt_text)) > 0)
);
comment on table public.media is 'Fotografias. is_public = usada em conteúdo publicado (bucket media-public).';

-- -----------------------------------------------------------------------------
-- Locais
-- -----------------------------------------------------------------------------
create table public.locations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 150),
  address text check (char_length(address) <= 300),
  maps_url text check (maps_url ~ '^https://' and char_length(maps_url) <= 500),
  latitude numeric(9, 6) check (latitude between -90 and 90),
  longitude numeric(9, 6) check (longitude between -180 and 180),
  notes text check (char_length(notes) <= 1000),
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((latitude is null) = (longitude is null))
);
comment on table public.locations is 'Sede, campos, pavilhões e outros locais.';

-- -----------------------------------------------------------------------------
-- Pessoas (direção, responsáveis)
-- -----------------------------------------------------------------------------
create table public.people (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 150),
  bio text check (char_length(bio) <= 2000),
  photo_media_id uuid references public.media (id) on delete set null,
  -- Só aparece no site com autorização explícita da pessoa (RGPD).
  is_public boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.board_members (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people (id) on delete cascade,
  position text not null check (char_length(btrim(position)) between 1 and 100),
  term_label text not null check (char_length(btrim(term_label)) between 1 and 50),
  sort_order integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.board_members is 'Composição da direção por mandato.';

-- -----------------------------------------------------------------------------
-- Modalidades e atividades
-- -----------------------------------------------------------------------------
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  category public.activity_category not null,
  -- Estado real da atividade, independente da publicação: uma atividade
  -- "planeada" pode estar publicada, mas nunca é apresentada como ativa.
  operating_status public.operating_status not null default 'planeada',
  summary text check (char_length(summary) <= 300),
  body public.rich_text not null default '{}',
  location_id uuid references public.locations (id) on delete set null,
  cover_media_id uuid references public.media (id) on delete set null,
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 160),
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.activity_staff (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities (id) on delete cascade,
  person_id uuid not null references public.people (id) on delete cascade,
  role_label text not null check (char_length(btrim(role_label)) between 1 and 100),
  sort_order integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (activity_id, person_id, role_label)
);
comment on table public.activity_staff is 'Responsáveis (treinadores, encenadores, coordenadores).';

-- Programas/competições com edições (ex.: Interfreguesias 2026).
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  edition text check (char_length(edition) <= 50),
  summary text check (char_length(summary) <= 300),
  body public.rich_text not null default '{}',
  info_for_guardians public.rich_text not null default '{}',
  cover_media_id uuid references public.media (id) on delete set null,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 160),
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities (id) on delete cascade,
  program_id uuid references public.programs (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  age_group text check (char_length(age_group) <= 60),
  season text check (char_length(season) <= 20),
  competition text check (char_length(competition) <= 150),
  notes text check (char_length(notes) <= 1000),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.schedules (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities (id) on delete cascade,
  team_id uuid references public.teams (id) on delete set null,
  -- ISO 8601: 1 = segunda-feira … 7 = domingo.
  weekday smallint not null check (weekday between 1 and 7),
  start_time time not null,
  end_time time not null,
  location_id uuid references public.locations (id) on delete set null,
  notes text check (char_length(notes) <= 300),
  valid_from date,
  valid_until date,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time),
  check (valid_until is null or valid_from is null or valid_until >= valid_from)
);
comment on table public.schedules is 'Horários semanais de treinos e ensaios.';

-- -----------------------------------------------------------------------------
-- Notícias, eventos e resultados
-- -----------------------------------------------------------------------------
create table public.news (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  excerpt text check (char_length(excerpt) <= 300),
  body public.rich_text not null default '{}',
  cover_media_id uuid references public.media (id) on delete set null,
  activity_id uuid references public.activities (id) on delete set null,
  program_id uuid references public.programs (id) on delete set null,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 160),
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  excerpt text check (char_length(excerpt) <= 300),
  body public.rich_text not null default '{}',
  starts_at timestamptz not null,
  ends_at timestamptz,
  all_day boolean not null default false,
  location_id uuid references public.locations (id) on delete set null,
  location_note text check (char_length(location_note) <= 200),
  cover_media_id uuid references public.media (id) on delete set null,
  activity_id uuid references public.activities (id) on delete set null,
  program_id uuid references public.programs (id) on delete set null,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 160),
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);

create table public.results (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  program_id uuid references public.programs (id) on delete set null,
  event_id uuid references public.events (id) on delete set null,
  played_on date not null,
  competition text check (char_length(competition) <= 150),
  opponent text check (char_length(opponent) <= 150),
  venue public.match_venue,
  score_for smallint check (score_for >= 0),
  score_against smallint check (score_against >= 0),
  -- Para modalidades por classificação (ex.: atletismo: "2.º lugar, 100 m").
  result_text text check (char_length(result_text) <= 300),
  notes text check (char_length(notes) <= 1000),
  status public.content_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((score_for is null) = (score_against is null)),
  check (score_for is not null or result_text is not null)
);

-- -----------------------------------------------------------------------------
-- Galerias
-- -----------------------------------------------------------------------------
create table public.galleries (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text check (char_length(description) <= 1000),
  taken_on date,
  activity_id uuid references public.activities (id) on delete set null,
  event_id uuid references public.events (id) on delete set null,
  program_id uuid references public.programs (id) on delete set null,
  cover_media_id uuid references public.media (id) on delete set null,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 160),
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gallery_items (
  gallery_id uuid not null references public.galleries (id) on delete cascade,
  media_id uuid not null references public.media (id) on delete cascade,
  position integer not null default 0,
  caption text check (char_length(caption) <= 500),
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (gallery_id, media_id)
);

-- -----------------------------------------------------------------------------
-- Páginas institucionais e contactos
-- -----------------------------------------------------------------------------
create table public.pages (
  id uuid primary key default gen_random_uuid(),
  -- Identificador fixo usado pelo site (ex.: 'historia', 'missao', 'instalacoes').
  key public.slug not null unique,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  summary text check (char_length(summary) <= 300),
  body public.rich_text not null default '{}',
  cover_media_id uuid references public.media (id) on delete set null,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 160),
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.contact_information (
  id uuid primary key default gen_random_uuid(),
  kind public.contact_kind not null,
  label text not null check (char_length(btrim(label)) between 1 and 80),
  value text not null check (char_length(btrim(value)) between 1 and 300),
  url text check (url ~ '^(https://|mailto:|tel:)' and char_length(url) <= 500),
  sort_order integer not null default 0,
  is_public boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind <> 'social' or url is not null)
);

-- Mensagens do formulário público. Inseridas APENAS pelo servidor, depois da
-- verificação anti-spam. Dados pessoais: conservação de 12 meses (D8).
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text not null check (
    char_length(email) between 3 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  phone text check (char_length(phone) <= 30),
  subject public.message_subject not null default 'geral',
  message text not null check (char_length(btrim(message)) between 1 and 5000),
  consent_at timestamptz not null,
  ip_hash text check (char_length(ip_hash) <= 128),
  user_agent text check (char_length(user_agent) <= 300),
  status public.message_status not null default 'novo',
  handled_by uuid references public.profiles (id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Triggers
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'media', 'locations', 'people', 'board_members', 'activities', 'activity_staff',
    'programs', 'teams', 'schedules', 'news', 'events', 'results', 'galleries',
    'gallery_items', 'pages', 'contact_information'
  ] loop
    execute format(
      'create trigger %I before insert or update on public.%I
         for each row execute function private.set_authorship()',
      t || '_set_authorship', t
    );
  end loop;

  foreach t in array array[
    'activities', 'programs', 'schedules', 'news', 'events', 'results', 'galleries', 'pages'
  ] loop
    execute format(
      'create trigger %I before insert or update on public.%I
         for each row execute function private.set_publication()',
      t || '_set_publication', t
    );
  end loop;
end;
$$;

create trigger contact_messages_touch_updated_at
  before update on public.contact_messages
  for each row execute function private.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Índices: chaves estrangeiras, listagens públicas e ordenação
-- -----------------------------------------------------------------------------
create index media_created_by_idx on public.media (created_by);
create index media_created_at_idx on public.media (created_at desc);
create index people_photo_media_id_idx on public.people (photo_media_id);
create index board_members_person_id_idx on public.board_members (person_id);
create index activities_location_id_idx on public.activities (location_id);
create index activities_cover_media_id_idx on public.activities (cover_media_id);
create index activities_published_idx on public.activities (sort_order, name)
  where status = 'published';
create index activity_staff_person_id_idx on public.activity_staff (person_id);
create index programs_cover_media_id_idx on public.programs (cover_media_id);
create index teams_activity_id_idx on public.teams (activity_id, sort_order);
create index teams_program_id_idx on public.teams (program_id);
create index schedules_activity_idx on public.schedules (activity_id, weekday, start_time);
create index schedules_team_id_idx on public.schedules (team_id);
create index schedules_location_id_idx on public.schedules (location_id);
create index news_published_idx on public.news (published_at desc) where status = 'published';
create index news_activity_id_idx on public.news (activity_id);
create index news_program_id_idx on public.news (program_id);
create index news_cover_media_id_idx on public.news (cover_media_id);
create index news_status_updated_idx on public.news (status, updated_at desc);
create index events_starts_at_idx on public.events (starts_at) where status = 'published';
create index events_location_id_idx on public.events (location_id);
create index events_activity_id_idx on public.events (activity_id);
create index events_program_id_idx on public.events (program_id);
create index events_cover_media_id_idx on public.events (cover_media_id);
create index results_team_idx on public.results (team_id, played_on desc);
create index results_program_id_idx on public.results (program_id);
create index results_event_id_idx on public.results (event_id);
create index galleries_published_idx on public.galleries (published_at desc)
  where status = 'published';
create index galleries_activity_id_idx on public.galleries (activity_id);
create index galleries_event_id_idx on public.galleries (event_id);
create index galleries_program_id_idx on public.galleries (program_id);
create index galleries_cover_media_id_idx on public.galleries (cover_media_id);
create index gallery_items_order_idx on public.gallery_items (gallery_id, position);
create index gallery_items_media_id_idx on public.gallery_items (media_id);
create index pages_cover_media_id_idx on public.pages (cover_media_id);
create index contact_information_order_idx on public.contact_information (sort_order);
create index contact_messages_status_idx on public.contact_messages (status, created_at desc);
create index contact_messages_created_at_idx on public.contact_messages (created_at);
create index contact_messages_ip_hash_idx on public.contact_messages (ip_hash, created_at desc);
create index contact_messages_handled_by_idx on public.contact_messages (handled_by);

-- Índices nas colunas de autoria (usadas em políticas e no "criado por").
do $$
declare
  t text;
begin
  foreach t in array array[
    'locations', 'people', 'board_members', 'activities', 'activity_staff',
    'programs', 'teams', 'schedules', 'news', 'events', 'results', 'galleries',
    'gallery_items', 'pages', 'contact_information'
  ] loop
    execute format('create index %I on public.%I (created_by)', t || '_created_by_idx', t);
  end loop;
end;
$$;
