-- Operações das galerias que mexem em mais do que uma linha, feitas numa só
-- transação: se uma parte falhar, nada fica a meio.
--
-- security invoker: correm com as permissões de quem chama, por isso o RLS de
-- galleries, gallery_items e media continua a decidir quem pode fazer o quê.

-- "Retirar da galeria": tira a capa (se for esta fotografia) e a linha da galeria.
create function public.remove_gallery_item(p_gallery_id uuid, p_media_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.galleries
     set cover_media_id = null
   where id = p_gallery_id and cover_media_id = p_media_id;

  delete from public.gallery_items
   where gallery_id = p_gallery_id and media_id = p_media_id;
  if not found then
    raise exception 'A fotografia não está nesta galeria.' using errcode = 'P0002';
  end if;
end;
$$;

-- Legenda nesta galeria e texto alternativo da fotografia, juntos.
create function public.save_gallery_item(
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
  if p_alt_text is null or char_length(btrim(p_alt_text)) = 0 then
    raise exception 'O texto alternativo é obrigatório.' using errcode = '23514';
  end if;

  update public.gallery_items
     set caption = nullif(btrim(p_caption), '')
   where gallery_id = p_gallery_id and media_id = p_media_id;
  if not found then
    raise exception 'A fotografia não está nesta galeria.' using errcode = 'P0002';
  end if;

  update public.media set alt_text = btrim(p_alt_text) where id = p_media_id;
  if not found then
    raise exception 'A fotografia já não existe.' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.remove_gallery_item(uuid, uuid) from public, anon;
revoke execute on function public.save_gallery_item(uuid, uuid, text, text) from public, anon;
grant execute on function public.remove_gallery_item(uuid, uuid) to authenticated;
grant execute on function public.save_gallery_item(uuid, uuid, text, text) to authenticated;
