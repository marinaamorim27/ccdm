-- O texto alternativo das fotografias passa a ser opcional (decisão do clube).
-- Sem texto, o site mostra a imagem com alt vazio.

alter table public.media drop constraint media_public_requires_alt;

-- Igual à versão anterior, sem recusar o texto alternativo vazio.
-- "create or replace" mantém as permissões já dadas à função.
create or replace function public.save_gallery_item(
  p_gallery_id uuid,
  p_media_id uuid,
  p_caption text,
  p_alt_text text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.gallery_items
     set caption = nullif(btrim(p_caption), '')
   where gallery_id = p_gallery_id and media_id = p_media_id;
  if not found then
    raise exception 'A fotografia não está nesta galeria.' using errcode = 'P0002';
  end if;

  update public.media set alt_text = coalesce(btrim(p_alt_text), '') where id = p_media_id;
  if not found then
    raise exception 'A fotografia já não existe.' using errcode = 'P0002';
  end if;
end;
$$;
