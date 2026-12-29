-- Resultados e classificação trazidos todos os dias do serviço de dados da
-- associação de futebol, com autorização da associação (dada por telefone ao
-- clube em dezembro de 2026). O serviço só responde a pedidos com a origem do
-- site da associação: por isso é que cada fonte guarda essa origem.
--
-- Corre dentro da base de dados, como a eliminação das mensagens antigas: não
-- precisa de chaves nem do cliente que ignora o RLS. As fontes são dados, não
-- código: sem nenhuma linha em private.league_sources não se faz nenhum pedido.

create extension if not exists http with schema extensions;

create table private.league_sources (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null unique references public.activities (id) on delete cascade,
  api_url text not null check (api_url ~ '^https://[^/]+$'),
  origin text not null check (origin ~ '^https://[^/]+$'),
  -- Números do escalão e do clube no serviço da associação.
  modality_id integer not null,
  club_id integer not null,
  -- Última classificação trazida: só se volta a escrever quando esta muda,
  -- para não desfazer uma correção feita no painel.
  position smallint,
  points smallint,
  played smallint,
  last_success_at timestamptz,
  last_error text,
  last_error_at timestamptz
);

-- Jogos já trazidos. Fica o registo mesmo que o resultado seja eliminado no
-- painel, para não voltar a aparecer no dia seguinte.
create table private.league_matches (
  source_id uuid not null references private.league_sources (id) on delete cascade,
  match_id integer not null,
  result_id uuid references public.results (id) on delete set null,
  played_on date not null,
  score_for smallint not null,
  score_against smallint not null,
  primary key (source_id, match_id)
);
create index league_matches_result_idx on private.league_matches (result_id);

alter table private.league_sources enable row level security;
alter table private.league_matches enable row level security;
revoke all on private.league_sources, private.league_matches from public, anon, authenticated;

-- Grava os resultados e a classificação do clube a partir das respostas do
-- serviço. Separada do pedido para se poder testar sem rede.
create or replace function private.apply_league(
  p_source uuid, p_season text, p_teams jsonb, p_rounds jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  source private.league_sources;
  team uuid;
  match record;
  known private.league_matches;
  existing uuid;
  standing record;
begin
  select * into strict source from private.league_sources where id = p_source;
  select t.id into team from public.teams t
  where t.activity_id = source.activity_id and t.season = p_season
  order by t.sort_order, t.created_at limit 1;
  if team is null then
    raise exception 'Sem equipa para a época %', p_season;
  end if;

  create temporary table if not exists league_games (
    match_id integer, home integer, away integer, home_goals text, away_goals text,
    played_at timestamptz
  ) on commit drop;
  truncate pg_temp.league_games;
  insert into pg_temp.league_games
  select (g ->> 'jorneyID')::integer, (g ->> 'Home')::integer, (g ->> 'Away')::integer,
    btrim(coalesce(g ->> 'homeGoals', '')), btrim(coalesce(g ->> 'awayGoals', '')),
    case when g ->> 'date' ~ '^[1-9]\d{3}-' then (g ->> 'date')::timestamptz end
  from jsonb_each(p_rounds) r, jsonb_array_elements(r.value) g;

  if not exists (
    select 1 from pg_temp.league_games where source.club_id in (home, away)
  ) then
    raise exception 'A resposta não tem jogos do clube';
  end if;

  for match in
    select g.match_id,
      (g.played_at at time zone 'Europe/Lisbon')::date as played_on,
      case when g.home = source.club_id then 'casa' else 'fora' end::public.match_venue as venue,
      (case when g.home = source.club_id then g.home_goals else g.away_goals end)::smallint as score_for,
      (case when g.home = source.club_id then g.away_goals else g.home_goals end)::smallint as score_against,
      -- "A.D.C. Retorta" escreve-se "ADC Retorta" no site do clube.
      btrim(replace(o.name, '.', '')) as opponent
    from pg_temp.league_games g
    join lateral (
      select t ->> 'name' as name from jsonb_array_elements(p_teams) t
      where (t ->> 'teamID')::integer
        = case when g.home = source.club_id then g.away else g.home end
      limit 1
    ) o on true
    where source.club_id in (g.home, g.away)
      and g.home_goals ~ '^\d{1,2}$' and g.away_goals ~ '^\d{1,2}$'
      and g.played_at <= now()
    order by g.played_at
  loop
    select * into known from private.league_matches m
    where m.source_id = source.id and m.match_id = match.match_id;
    if found then
      -- A associação corrigiu o jogo: segue-se a correção, a não ser que
      -- alguém tenha mexido neste resultado no painel.
      if (known.played_on, known.score_for, known.score_against)
        is distinct from (match.played_on, match.score_for, match.score_against)
      then
        update public.results r
        set played_on = match.played_on,
          score_for = match.score_for,
          score_against = match.score_against
        where r.id = known.result_id and r.updated_by is null
          and (r.played_on, r.score_for, r.score_against)
            = (known.played_on, known.score_for, known.score_against);
        update private.league_matches m
        set played_on = match.played_on,
          score_for = match.score_for,
          score_against = match.score_against
        where m.source_id = source.id and m.match_id = match.match_id;
      end if;
      continue;
    end if;

    -- Já escrito à mão: fica como está e só se regista que é este jogo.
    select r.id into existing from public.results r
    where r.team_id = team
      and (r.played_on = match.played_on
        or (r.venue = match.venue
          and lower(replace(r.opponent, '.', '')) = lower(match.opponent)))
      and not exists (select 1 from private.league_matches m where m.result_id = r.id)
    order by (r.played_on = match.played_on) desc
    limit 1;
    if existing is null then
      insert into public.results
        (team_id, played_on, opponent, venue, score_for, score_against, status, published_at)
      values
        (team, match.played_on, match.opponent, match.venue, match.score_for,
         match.score_against, 'published', now())
      returning id into existing;
    end if;
    insert into private.league_matches
      (source_id, match_id, result_id, played_on, score_for, score_against)
    values
      (source.id, match.match_id, existing, match.played_on, match.score_for, match.score_against);
  end loop;

  -- A classificação, pelas regras da página da associação: pontos; em caso de
  -- empate, os golos entre as duas equipas (se já fizeram os dois jogos), a
  -- diferença de golos e os golos marcados. "a"–"a" é falta das duas equipas.
  with sides as (
    select home as club, away as rival, home_goals as gf, away_goals as ga from pg_temp.league_games
    union all
    select away, home, away_goals, home_goals from pg_temp.league_games
  ),
  scored as (
    select club, rival, gf::integer as gf, ga::integer as ga from sides
    where gf ~ '^\d{1,2}$' and ga ~ '^\d{1,2}$'
    union all
    select club, rival, null, null from sides where gf = 'a' and ga = 'a'
  ),
  totals as (
    select club, count(*) as played,
      sum(case when gf > ga then 3 when gf = ga then 1 else 0 end) as points,
      coalesce(sum(gf - ga), 0) as difference, coalesce(sum(gf), 0) as goals
    from scored group by club
  ),
  ours as (select * from totals where club = source.club_id)
  select ours.points, ours.played, 1 + (
    select count(*) from totals t
    left join lateral (
      select case when count(*) = 2 then sum(s.gf - s.ga) else 0 end as balance
      from scored s where s.club = t.club and s.rival = ours.club and s.gf is not null
    ) d on true
    where t.club <> ours.club
      and (t.points, d.balance, t.difference, t.goals)
        > (ours.points, 0, ours.difference, ours.goals)
  ) as position
  into standing from ours;

  if found and (source.position, source.points, source.played)
    is distinct from (standing.position::smallint, standing.points::smallint, standing.played::smallint)
  then
    update public.activity_sections s
    set league_position = standing.position,
      league_points = standing.points,
      league_played = standing.played,
      league_updated_on = (now() at time zone 'Europe/Lisbon')::date
    where s.activity_id = source.activity_id and s.kind = 'classificacao'
      and (s.league_position, s.league_points, s.league_played)
        is distinct from (standing.position::smallint, standing.points::smallint, standing.played::smallint);
    update private.league_sources
    set position = standing.position, points = standing.points, played = standing.played
    where id = source.id;
  end if;
end;
$$;

create or replace function private.fetch_league(p_source private.league_sources, p_path text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  response extensions.http_response;
begin
  select * into response from extensions.http((
    'GET', p_source.api_url || p_path,
    array[extensions.http_header('Origin', p_source.origin)], null, null
  )::extensions.http_request);
  if response.status <> 200 then
    raise exception 'O serviço respondeu % em %', response.status, p_path;
  end if;
  return response.content::jsonb;
end;
$$;

-- Trata de cada fonte. Se algo falhar, essa fonte fica como estava e o erro
-- fica registado; volta a tentar no dia seguinte.
create or replace function private.sync_leagues()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  source private.league_sources;
  season record;
  path text;
begin
  for source in select * from private.league_sources loop
    begin
      perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MSEC', '20000');
      select s ->> 'seasonID' as id, s ->> 'season' as name into season
      from jsonb_array_elements(private.fetch_league(source, '/seasons')) s
      where s ->> 'season' in (
        select t.season from public.teams t where t.activity_id = source.activity_id
      )
      order by s ->> 'season' desc limit 1;
      if not found then
        raise exception 'Nenhuma época da associação corresponde às equipas do clube';
      end if;
      path := format('/seasons/%s/teams/modality/%s', season.id::integer, source.modality_id);
      perform private.apply_league(
        source.id, season.name,
        private.fetch_league(source, path),
        private.fetch_league(source, path || '/jorneys')
      );
      update private.league_sources
      set last_success_at = now(), last_error = null, last_error_at = null
      where id = source.id;
    exception when others then
      update private.league_sources
      set last_error = left(sqlerrm, 500), last_error_at = now()
      where id = source.id;
    end;
  end loop;
end;
$$;

revoke all on function
  private.apply_league(uuid, text, jsonb, jsonb),
  private.fetch_league(private.league_sources, text),
  private.sync_leagues()
from public, anon, authenticated;

-- Todos os dias às 06:20 (UTC), depois dos jogos da noite anterior.
select cron.schedule('ccdm-resultados-da-associacao', '20 6 * * *', 'select private.sync_leagues()');
