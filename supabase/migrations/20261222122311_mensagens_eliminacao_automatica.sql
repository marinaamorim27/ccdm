-- Fase 5, parte 4: as mensagens do formulário de contacto são eliminadas
-- automaticamente 12 meses depois de chegarem (decisão D8).
--
-- Em produção a extensão pg_cron tem de estar ativa no Supabase (Database →
-- Extensions) antes de aplicar esta migração.

create extension if not exists pg_cron with schema pg_catalog;

-- Apaga as mensagens com mais de 12 meses e devolve quantas apagou. Corre como
-- o dono da função; o histórico regista a eliminação sem pessoa ("Sistema").
create or replace function private.purge_old_contact_messages()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  delete from public.contact_messages
  where created_at < now() - interval '12 months';
  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function private.purge_old_contact_messages() from public, anon, authenticated;

-- Todos os dias às 03:15 (UTC). cron.schedule substitui um trabalho com o
-- mesmo nome, por isso repetir a migração não duplica o trabalho.
select cron.schedule(
  'ccdm-eliminar-mensagens-antigas',
  '15 3 * * *',
  'select private.purge_old_contact_messages()'
);
