begin;
select no_plan();

insert into public.activities (id, slug, name, category, status, published_at) values
  ('00000000-0000-4000-8000-0000000000a1', 'liga-teste', 'Liga teste', 'desporto', 'published', now());
insert into public.teams (id, activity_id, name, season) values
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000a1', 'Clube', '2026/2027');
insert into public.activity_sections (activity_id, kind, title, league_position, league_points, league_played) values
  ('00000000-0000-4000-8000-0000000000a1', 'classificacao', 'Classificação', 9, 0, 0);
insert into private.league_sources (id, activity_id, api_url, origin, modality_id, club_id) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-0000000000a1',
   'https://api.exemplo.pt', 'https://www.exemplo.pt', 1, 3);
-- Escrito à mão antes da primeira atualização, com outro nome e outra data.
insert into public.results (team_id, played_on, opponent, venue, score_for, score_against, status, published_at) values
  ('00000000-0000-4000-8000-0000000000b1', '2026-10-03', 'ad rival um', 'casa', 9, 9, 'published', now());

create function pg_temp.game(id int, home int, away int, hg text, ag text, at text) returns jsonb
language sql as $$
  select jsonb_build_object('jorneyID', id, 'Home', home, 'Away', away,
    'homeGoals', hg, 'awayGoals', ag, 'date', at)
$$;
create function pg_temp.sync(second_score text, last_score text) returns void language sql as $$
  select private.apply_league('00000000-0000-4000-8000-0000000000c1', '2026/2027',
    '[{"teamID":1,"name":"A.D. Rival Um"},{"teamID":2,"name":"Rival Dois F.C."},{"teamID":3,"name":"Clube"}]',
    jsonb_build_object(
      '1', jsonb_build_array(pg_temp.game(11, 3, 1, '2', '1', '2026-10-04T14:30:00.000Z')),
      '2', jsonb_build_array(
        -- 23:30 UTC no verão já é o dia seguinte em Portugal.
        pg_temp.game(12, 2, 3, '0', second_score, '2026-10-10T23:30:00.000Z'),
        pg_temp.game(13, 1, 2, 'a', 'a', '2026-10-10T14:30:00.000Z')),
      '3', jsonb_build_array(
        pg_temp.game(14, 1, 3, last_score, case when last_score = '' then '' else '0' end, '2026-10-18T14:30:00.000Z'),
        pg_temp.game(15, 3, 2, '', '', '0000-00-00 00:00:00'),
        pg_temp.game(16, 3, 2, '1', '0', '2999-01-01T14:30:00.000Z'))));
$$;
create view pg_temp.shown as
  select r.opponent || ' ' || r.played_on || ' ' || r.venue || ' ' || r.score_for || '-' || r.score_against as line
  from public.results r where r.team_id = '00000000-0000-4000-8000-0000000000b1';
create view pg_temp.standing as
  select league_position || '/' || league_points || '/' || league_played as line
  from public.activity_sections where kind = 'classificacao' and activity_id = '00000000-0000-4000-8000-0000000000a1';

select pg_temp.sync('1', '');
select set_eq('select line from pg_temp.shown',
  array['ad rival um 2026-10-03 casa 9-9', 'Rival Dois FC 2026-10-11 fora 1-0'],
  'acrescenta o jogo novo, não repete o que foi escrito à mão e ignora os por jogar');
-- Como na página da associação, contam todos os jogos com golos, mesmo o que
-- tem a data errada (2999) e ainda não aparece nos resultados.
select is((select line from pg_temp.standing), '1/9/3', 'calcula o lugar, os pontos e os jogos');
select is((select count(*)::int from public.results where opponent = 'Rival Dois FC' and status = 'published'),
  1, 'o resultado novo fica publicado');

select pg_temp.sync('1', '');
select is((select count(*)::int from pg_temp.shown), 2, 'repetir não duplica resultados');

select pg_temp.sync('3', '');
select ok(exists (select 1 from pg_temp.shown where line = 'Rival Dois FC 2026-10-11 fora 3-0'),
  'segue uma correção da associação');

update public.results set score_for = 4 where opponent = 'Rival Dois FC';
select pg_temp.sync('5', '');
select ok(exists (select 1 from pg_temp.shown where line = 'Rival Dois FC 2026-10-11 fora 4-0'),
  'não substitui um resultado corrigido no painel');

delete from public.results where opponent = 'Rival Dois FC';
select pg_temp.sync('5', '');
select is((select count(*)::int from pg_temp.shown), 1, 'um resultado eliminado no painel não volta');

update public.activity_sections set league_position = 8
where kind = 'classificacao' and activity_id = '00000000-0000-4000-8000-0000000000a1';
select pg_temp.sync('5', '');
select is((select line from pg_temp.standing), (
  select '8/' || league_points || '/' || league_played from public.activity_sections
  where kind = 'classificacao' and activity_id = '00000000-0000-4000-8000-0000000000a1'),
  'sem jogos novos, não desfaz uma correção da classificação');

select throws_ok($$select private.apply_league('00000000-0000-4000-8000-0000000000c1', '2026/2027', '[]', '{}')$$,
  'A resposta não tem jogos do clube', 'uma resposta vazia não altera nada');

update private.league_sources set api_url = 'https://127.0.0.1:9';
select lives_ok('select private.sync_leagues()', 'se o serviço falhar, a tarefa não rebenta');
-- O erro tem de vir da rede: qualquer outro quer dizer que o pedido nem chegou a sair.
select matches((select last_error from private.league_sources), '(?i)connect',
  'e o erro da ligação fica registado');
select ok((select last_success_at is null from private.league_sources), 'sem contar como atualizado');

select ok(not has_function_privilege('anon', 'private.sync_leagues()', 'execute'),
  'um visitante não pode correr a atualização');
select ok(not has_function_privilege('authenticated', 'private.sync_leagues()', 'execute'),
  'um utilizador com sessão não pode correr a atualização');
select ok(not has_table_privilege('authenticated', 'private.league_sources', 'select'),
  'um utilizador com sessão não vê as fontes');
select is((select schedule from cron.job where jobname = 'ccdm-resultados-da-associacao'), '20 6 * * *',
  'a atualização corre todos os dias às 06:20 (UTC)');

select * from finish();
rollback;
