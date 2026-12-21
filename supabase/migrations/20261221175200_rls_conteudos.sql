-- =============================================================================
-- CCDM — Permissões e políticas RLS dos conteúdos
-- =============================================================================
-- Público (anon e qualquer sessão): só conteúdo publicado (status = 'published'
--   e published_at <= now()) ou explicitamente público (is_public).
-- Equipa (editor+): lê tudo, incluindo rascunhos (na mesma política de leitura,
--   para o Postgres avaliar uma só política por consulta).
-- Escrita: ver matriz em docs/01-auditoria-e-proposta.md, secção 2.6.
-- =============================================================================

do $$
declare
  t text;
begin
  foreach t in array array[
    'media', 'locations', 'people', 'board_members', 'activities', 'activity_staff',
    'programs', 'teams', 'schedules', 'news', 'events', 'results', 'galleries',
    'gallery_items', 'pages', 'contact_information', 'contact_messages'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;

  -- Leitura pública (as políticas decidem que linhas).
  foreach t in array array[
    'media', 'locations', 'people', 'board_members', 'activities', 'activity_staff',
    'programs', 'teams', 'schedules', 'news', 'events', 'results', 'galleries',
    'gallery_items', 'pages', 'contact_information'
  ] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
  end loop;

  -- Mensagens: nunca acessíveis ao público; inseridas só pelo servidor.
  grant select, update, delete on public.contact_messages to authenticated;
end;
$$;

-- -----------------------------------------------------------------------------
-- Conteúdos geridos por editores: notícias, eventos, galerias, horários, resultados
-- -----------------------------------------------------------------------------

-- Notícias
create policy "news: leitura (publicado ou equipa)"
  on public.news for select to anon, authenticated
  using (
    (status = 'published' and published_at <= now())
    or (select private.has_min_role('editor'))
  );
create policy "news: criar (editor)"
  on public.news for insert to authenticated
  with check ((select private.has_min_role('editor')));
create policy "news: editar (editor)"
  on public.news for update to authenticated
  using ((select private.has_min_role('editor')))
  with check ((select private.has_min_role('editor')));
create policy "news: eliminar (direção ou autor)"
  on public.news for delete to authenticated
  using (
    (select private.has_min_role('direcao'))
    or ((select private.has_min_role('editor')) and created_by = (select auth.uid()))
  );

-- Eventos
create policy "events: leitura (publicado ou equipa)"
  on public.events for select to anon, authenticated
  using (
    (status = 'published' and published_at <= now())
    or (select private.has_min_role('editor'))
  );
create policy "events: criar (editor)"
  on public.events for insert to authenticated
  with check ((select private.has_min_role('editor')));
create policy "events: editar (editor)"
  on public.events for update to authenticated
  using ((select private.has_min_role('editor')))
  with check ((select private.has_min_role('editor')));
create policy "events: eliminar (direção ou autor)"
  on public.events for delete to authenticated
  using (
    (select private.has_min_role('direcao'))
    or ((select private.has_min_role('editor')) and created_by = (select auth.uid()))
  );

-- Galerias
create policy "galleries: leitura (publicado ou equipa)"
  on public.galleries for select to anon, authenticated
  using (
    (status = 'published' and published_at <= now())
    or (select private.has_min_role('editor'))
  );
create policy "galleries: criar (editor)"
  on public.galleries for insert to authenticated
  with check ((select private.has_min_role('editor')));
create policy "galleries: editar (editor)"
  on public.galleries for update to authenticated
  using ((select private.has_min_role('editor')))
  with check ((select private.has_min_role('editor')));
create policy "galleries: eliminar (direção ou autor)"
  on public.galleries for delete to authenticated
  using (
    (select private.has_min_role('direcao'))
    or ((select private.has_min_role('editor')) and created_by = (select auth.uid()))
  );

-- Fotografias de cada galeria (visíveis se a galeria estiver publicada)
create policy "gallery_items: leitura (público ou equipa)"
  on public.gallery_items for select to anon, authenticated
  using (
    (exists (
      select 1 from public.galleries g
      where g.id = gallery_id and g.status = 'published' and g.published_at <= now()
    ))
    or (select private.has_min_role('editor'))
  );
create policy "gallery_items: criar (editor)"
  on public.gallery_items for insert to authenticated
  with check ((select private.has_min_role('editor')));
create policy "gallery_items: editar (editor)"
  on public.gallery_items for update to authenticated
  using ((select private.has_min_role('editor')))
  with check ((select private.has_min_role('editor')));
create policy "gallery_items: remover (editor)"
  on public.gallery_items for delete to authenticated
  using ((select private.has_min_role('editor')));

-- Horários (visíveis se publicados e se a modalidade estiver publicada)
create policy "schedules: leitura (publicado ou equipa)"
  on public.schedules for select to anon, authenticated
  using (
    (status = 'published' and published_at <= now()
    and exists (
      select 1 from public.activities a
      where a.id = activity_id and a.status = 'published' and a.published_at <= now()
    ))
    or (select private.has_min_role('editor'))
  );
create policy "schedules: criar (editor)"
  on public.schedules for insert to authenticated
  with check ((select private.has_min_role('editor')));
create policy "schedules: editar (editor)"
  on public.schedules for update to authenticated
  using ((select private.has_min_role('editor')))
  with check ((select private.has_min_role('editor')));
create policy "schedules: eliminar (direção ou autor)"
  on public.schedules for delete to authenticated
  using (
    (select private.has_min_role('direcao'))
    or ((select private.has_min_role('editor')) and created_by = (select auth.uid()))
  );

-- Resultados (visíveis se publicados e se a modalidade da equipa estiver publicada)
create policy "results: leitura (publicado ou equipa)"
  on public.results for select to anon, authenticated
  using (
    (status = 'published' and published_at <= now()
    and exists (
      select 1 from public.teams tm
      join public.activities a on a.id = tm.activity_id
      where tm.id = team_id and a.status = 'published' and a.published_at <= now()
    ))
    or (select private.has_min_role('editor'))
  );
create policy "results: criar (editor)"
  on public.results for insert to authenticated
  with check ((select private.has_min_role('editor')));
create policy "results: editar (editor)"
  on public.results for update to authenticated
  using ((select private.has_min_role('editor')))
  with check ((select private.has_min_role('editor')));
create policy "results: eliminar (direção ou autor)"
  on public.results for delete to authenticated
  using (
    (select private.has_min_role('direcao'))
    or ((select private.has_min_role('editor')) and created_by = (select auth.uid()))
  );

-- -----------------------------------------------------------------------------
-- Biblioteca de imagens e locais (editores carregam e escolhem)
-- -----------------------------------------------------------------------------
create policy "media: leitura (publicadas ou equipa)"
  on public.media for select to anon, authenticated
  using (
    (is_public)
    or (select private.has_min_role('editor'))
  );
create policy "media: carregar (editor)"
  on public.media for insert to authenticated
  with check ((select private.has_min_role('editor')));
create policy "media: editar (editor)"
  on public.media for update to authenticated
  using ((select private.has_min_role('editor')))
  with check ((select private.has_min_role('editor')));
create policy "media: eliminar (direção ou autor)"
  on public.media for delete to authenticated
  using (
    (select private.has_min_role('direcao'))
    or ((select private.has_min_role('editor')) and created_by = (select auth.uid()))
  );

create policy "locations: leitura (público ou equipa)"
  on public.locations for select to anon, authenticated
  using (
    (true)
    or (select private.has_min_role('editor'))
  );
create policy "locations: criar (editor)"
  on public.locations for insert to authenticated
  with check ((select private.has_min_role('editor')));
create policy "locations: editar (editor)"
  on public.locations for update to authenticated
  using ((select private.has_min_role('editor')))
  with check ((select private.has_min_role('editor')));
create policy "locations: eliminar (direção)"
  on public.locations for delete to authenticated
  using ((select private.has_min_role('direcao')));

-- -----------------------------------------------------------------------------
-- Estrutura institucional gerida pela direção
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'activities', 'programs', 'pages', 'teams', 'activity_staff', 'people',
    'board_members', 'contact_information'
  ] loop
    execute format(
      'create policy %I on public.%I for insert to authenticated
         with check ((select private.has_min_role(''direcao'')))',
      t || ': criar (direção)', t
    );
    execute format(
      'create policy %I on public.%I for update to authenticated
         using ((select private.has_min_role(''direcao'')))
         with check ((select private.has_min_role(''direcao'')))',
      t || ': editar (direção)', t
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated
         using ((select private.has_min_role(''direcao'')))',
      t || ': eliminar (direção)', t
    );
  end loop;
end;
$$;

create policy "activities: leitura (publicado ou equipa)"
  on public.activities for select to anon, authenticated
  using (
    (status = 'published' and published_at <= now())
    or (select private.has_min_role('editor'))
  );

create policy "programs: leitura (publicado ou equipa)"
  on public.programs for select to anon, authenticated
  using (
    (status = 'published' and published_at <= now())
    or (select private.has_min_role('editor'))
  );

create policy "pages: leitura (publicado ou equipa)"
  on public.pages for select to anon, authenticated
  using (
    (status = 'published' and published_at <= now())
    or (select private.has_min_role('editor'))
  );

create policy "teams: leitura (público ou equipa)"
  on public.teams for select to anon, authenticated
  using (
    (is_active
    and exists (
      select 1 from public.activities a
      where a.id = activity_id and a.status = 'published' and a.published_at <= now()
    ))
    or (select private.has_min_role('editor'))
  );

create policy "people: leitura (autorizadas ou equipa)"
  on public.people for select to anon, authenticated
  using (
    (is_public)
    or (select private.has_min_role('editor'))
  );

create policy "board_members: leitura (público ou equipa)"
  on public.board_members for select to anon, authenticated
  using (
    (exists (select 1 from public.people p where p.id = person_id and p.is_public))
    or (select private.has_min_role('editor'))
  );

create policy "activity_staff: leitura (público ou equipa)"
  on public.activity_staff for select to anon, authenticated
  using (
    (exists (select 1 from public.people p where p.id = person_id and p.is_public)
    and exists (
      select 1 from public.activities a
      where a.id = activity_id and a.status = 'published' and a.published_at <= now()
    ))
    or (select private.has_min_role('editor'))
  );

create policy "contact_information: leitura (público ou equipa)"
  on public.contact_information for select to anon, authenticated
  using (
    (is_public)
    or (select private.has_min_role('editor'))
  );

-- -----------------------------------------------------------------------------
-- Mensagens do formulário (só direção)
-- -----------------------------------------------------------------------------
create policy "contact_messages: leitura (direção)"
  on public.contact_messages for select to authenticated
  using ((select private.has_min_role('direcao')));
create policy "contact_messages: tratar (direção)"
  on public.contact_messages for update to authenticated
  using ((select private.has_min_role('direcao')))
  with check ((select private.has_min_role('direcao')));
create policy "contact_messages: eliminar (direção)"
  on public.contact_messages for delete to authenticated
  using ((select private.has_min_role('direcao')));

-- A direção só pode mudar o estado da mensagem, nunca o conteúdo enviado.
revoke update on public.contact_messages from authenticated;
grant update (status, handled_by, handled_at) on public.contact_messages to authenticated;
