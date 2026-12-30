-- A equipa escolhe o evento que abre a página inicial (decisão do clube).
-- Só pode haver um: ao escolher outro, o anterior deixa de estar em destaque.
-- Sem escolha, ou se o evento escolhido já passou, o site mostra o próximo evento.

alter table public.events add column is_featured boolean not null default false;

create unique index events_one_featured_idx on public.events (is_featured) where is_featured;

create or replace function private.keep_one_featured_event()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.events set is_featured = false where is_featured and id <> new.id;
  return new;
end;
$$;

create trigger events_one_featured
  before insert or update of is_featured on public.events
  for each row when (new.is_featured)
  execute function private.keep_one_featured_event();
