-- Fotografia opcional de cada jogador, treinador ou membro. Só é pública
-- enquanto a pessoa autorizar aparecer no site (ver syncMediaVisibility).
alter table public.activity_section_items
  add column photo_media_id uuid references public.media (id) on delete set null;
create index activity_section_items_photo_media_id_idx
  on public.activity_section_items (photo_media_id);
