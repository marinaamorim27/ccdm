-- O nome certo da opção é CURLOPT_TIMEOUT_MS: com o anterior, a atualização
-- parava antes de fazer o primeiro pedido.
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
      perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '20000');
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
