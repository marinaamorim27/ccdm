-- =============================================================================
-- CCDM — Armazenamento de fotografias (decisão D6)
-- =============================================================================
--   media-private: uploads e rascunhos. Só a equipa consegue ler.
--   media-public:  apenas imagens usadas em conteúdo publicado. Lidas pelo
--                  público através do URL público; a listagem do bucket NÃO é
--                  permitida ao público.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('media-private', 'media-private', false, 15728640,
   array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('media-public', 'media-public', true, 15728640,
   array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Bucket privado ---------------------------------------------------------------
create policy "media-private: leitura pela equipa"
  on storage.objects for select to authenticated
  using (bucket_id = 'media-private' and (select private.has_min_role('editor')));

create policy "media-private: carregar (editor)"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media-private' and (select private.has_min_role('editor')));

create policy "media-private: substituir (editor)"
  on storage.objects for update to authenticated
  using (bucket_id = 'media-private' and (select private.has_min_role('editor')))
  with check (bucket_id = 'media-private' and (select private.has_min_role('editor')));

create policy "media-private: eliminar (direção ou autor)"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'media-private'
    and (
      (select private.has_min_role('direcao'))
      or ((select private.has_min_role('editor')) and owner_id = (select auth.uid())::text)
    )
  );

-- Bucket público (escrita pela equipa ao publicar/retirar) -----------------------
-- Sem política de leitura para anon: o URL público funciona, mas não é
-- possível listar o conteúdo do bucket.
create policy "media-public: leitura pela equipa"
  on storage.objects for select to authenticated
  using (bucket_id = 'media-public' and (select private.has_min_role('editor')));

create policy "media-public: publicar (editor)"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media-public' and (select private.has_min_role('editor')));

create policy "media-public: substituir (editor)"
  on storage.objects for update to authenticated
  using (bucket_id = 'media-public' and (select private.has_min_role('editor')))
  with check (bucket_id = 'media-public' and (select private.has_min_role('editor')));

create policy "media-public: retirar (editor)"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media-public' and (select private.has_min_role('editor')));
