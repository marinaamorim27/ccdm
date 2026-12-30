begin;
select no_plan();

-- ---------------------------------------------------------------------------
-- Eliminação automática das mensagens com mais de 12 meses (decisão D8)
-- ---------------------------------------------------------------------------
insert into public.contact_messages (name, email, subject, message, consent_at, created_at) values
  ('Teste antiga', 'antiga@exemplo.pt', 'geral', 'Mensagem com 13 meses.', now(), now() - interval '13 months'),
  ('Teste recente', 'recente@exemplo.pt', 'geral', 'Mensagem com 11 meses.', now(), now() - interval '11 months'),
  ('Teste hoje', 'hoje@exemplo.pt', 'geral', 'Mensagem de hoje.', now(), now());

select ok(
  private.purge_old_contact_messages() >= 1,
  'a eliminação apaga as mensagens com mais de 12 meses e diz quantas'
);
select is(
  (select count(*)::int from public.contact_messages where email = 'antiga@exemplo.pt'), 0,
  'a mensagem com 13 meses foi eliminada'
);
select is(
  (select count(*)::int from public.contact_messages
    where email in ('recente@exemplo.pt', 'hoje@exemplo.pt')), 2,
  'as mensagens com menos de 12 meses ficam'
);
select is(private.purge_old_contact_messages(), 0, 'repetir não apaga mais nada');

select ok(
  not has_function_privilege('anon', 'private.purge_old_contact_messages()', 'execute'),
  'um visitante não pode correr a eliminação'
);
select ok(
  not has_function_privilege('authenticated', 'private.purge_old_contact_messages()', 'execute'),
  'um utilizador com sessão não pode correr a eliminação'
);
select is(
  (select schedule from cron.job where jobname = 'ccdm-eliminar-mensagens-antigas'), '15 3 * * *',
  'a eliminação corre todos os dias às 03:15 (UTC)'
);

select * from finish();
rollback;
