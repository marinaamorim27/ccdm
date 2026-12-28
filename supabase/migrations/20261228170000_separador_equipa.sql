-- O clube tem uma só equipa por atividade: o separador chama-se "Equipa" e
-- mostra também os jogadores (lista própria do separador).
update public.activity_sections set title = 'Equipa' where kind = 'equipas' and title = 'Equipas';

create or replace function private.add_default_activity_sections()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.activity_sections (activity_id, kind, title, sort_order)
  values
    (new.id, 'resultados', 'Resultados', 10),
    (new.id, 'agenda', 'Agenda', 20),
    (new.id, 'noticias', 'Notícias', 30),
    (new.id, 'equipas', 'Equipa', 40),
    (new.id, 'responsaveis', 'Responsáveis', 50),
    (new.id, 'horarios', 'Horários', 60);
  return null;
end;
$$;
