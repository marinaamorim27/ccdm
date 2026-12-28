-- =============================================================================
-- Dados de EXEMPLO, só para o Supabase local (desenvolvimento, testes e
-- capturas). Corre em `supabase db reset`; `supabase db push` NÃO o aplica,
-- por isso nunca chega à produção. Tudo está marcado "(exemplo)".
--
-- As datas são relativas ao momento do reset, para que os eventos "próximos"
-- continuem no futuro. As fotografias são carregadas à parte com
-- `npm run local:fotos` (ficam fora do git).
-- =============================================================================

-- Fotografias (bucket público; os ficheiros vêm de npm run local:fotos)
insert into public.media (id, bucket, storage_path, mime_type, width, height, size_bytes, alt_text, is_public)
values
  ('00000000-0000-4000-a000-000000000001', 'media-public', 'exemplo/futebol-22.webp', 'image/webp',
   1600, 1068, 200000,
   'Jogador do CCDM com o número 22 controla a bola perante um adversário, num relvado sintético.', true),
  ('00000000-0000-4000-a000-000000000002', 'media-public', 'exemplo/futebol-lance.webp', 'image/webp',
   1066, 1600, 200000,
   'Jogadores do CCDM e da equipa adversária olham para a bola no ar durante um jogo.', true),
  ('00000000-0000-4000-a000-000000000003', 'media-public', 'exemplo/tenis-de-mesa.webp', 'image/webp',
   1500, 2000, 200000,
   'Três praticantes de ténis de mesa com a t-shirt do CCDM, de raquete na mão, a sorrir.', true);

insert into public.locations (id, name, address)
values
  ('00000000-0000-4000-b000-000000000001', 'Campo de jogos (exemplo)', 'Morada do campo (exemplo)'),
  ('00000000-0000-4000-b000-000000000002', 'Sede (exemplo)', 'Morada da sede (exemplo)');

-- Atividades: quatro publicadas (uma planeada) e uma em rascunho
insert into public.activities
  (id, slug, name, category, operating_status, summary, body, location_id, cover_media_id,
   sort_order, status, published_at)
values
  ('00000000-0000-4000-c000-000000000001', 'futebol-senior', 'Futebol sénior', 'desporto', 'ativa',
   'Equipa sénior de futebol (exemplo).',
   '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Texto de apresentação da equipa, escrito pela direção no painel (exemplo)."}]}]}',
   '00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000001',
   1, 'published', now() - interval '30 days'),
  ('00000000-0000-4000-c000-000000000002', 'tenis-de-mesa', 'Ténis de mesa', 'desporto', 'ativa',
   'Treinos para todas as idades (exemplo).', '{}', '00000000-0000-4000-b000-000000000002',
   '00000000-0000-4000-a000-000000000003', 2, 'published', now() - interval '30 days'),
  ('00000000-0000-4000-c000-000000000003', 'teatro', 'Teatro', 'cultura', 'ativa',
   'Grupo de teatro amador (exemplo).', '{}', '00000000-0000-4000-b000-000000000002', null,
   3, 'published', now() - interval '30 days'),
  ('00000000-0000-4000-c000-000000000004', 'atletismo', 'Atletismo', 'desporto', 'planeada',
   'Atividade em preparação: ainda sem treinos (exemplo).', '{}', null, null,
   4, 'published', now() - interval '30 days'),
  ('00000000-0000-4000-c000-000000000005', 'futsal-exemplo', 'Futsal (rascunho)', 'desporto', 'planeada',
   'Rascunho: não pode aparecer no site (exemplo).', '{}', null, null, 5, 'draft', null);

insert into public.teams (id, activity_id, name, age_group, season, competition, sort_order)
values
  ('00000000-0000-4000-d000-000000000001', '00000000-0000-4000-c000-000000000001',
   'Seniores (exemplo)', 'Seniores', '2026/2027', 'Competição (exemplo)', 1);

insert into public.schedules
  (activity_id, team_id, weekday, start_time, end_time, location_id, status, published_at)
values
  ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-d000-000000000001', 2, '20:00', '21:30',
   '00000000-0000-4000-b000-000000000001', 'published', now() - interval '30 days'),
  ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-d000-000000000001', 4, '20:00', '21:30',
   '00000000-0000-4000-b000-000000000001', 'published', now() - interval '30 days'),
  ('00000000-0000-4000-c000-000000000001', null, 6, '10:00', '11:00',
   '00000000-0000-4000-b000-000000000001', 'draft', null);

-- Pessoas: só as marcadas como públicas aparecem no site
insert into public.people (id, name, is_public)
values
  ('00000000-0000-4000-e000-000000000001', 'Responsável público (exemplo)', true),
  ('00000000-0000-4000-e000-000000000002', 'Responsável privado (exemplo)', false),
  ('00000000-0000-4000-e000-000000000003', 'Membro público (exemplo)', true),
  ('00000000-0000-4000-e000-000000000004', 'Membro privado (exemplo)', false);

insert into public.activity_staff (activity_id, person_id, role_label, sort_order)
values
  ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-e000-000000000001', 'Treinador (exemplo)', 1),
  ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-e000-000000000002', 'Adjunto (exemplo)', 2);

-- Separadores próprios (os outros são criados com cada atividade)
insert into public.activity_sections (id, activity_id, kind, title, sort_order)
values
  ('00000000-0000-4000-f000-000000000001', '00000000-0000-4000-c000-000000000001', 'pessoas', 'Jogadores', 5);

insert into public.activity_section_items (section_id, title, detail, is_public, sort_order)
values
  ('00000000-0000-4000-f000-000000000001', 'Jogador autorizado (exemplo)', 'Guarda-redes', true, 1),
  ('00000000-0000-4000-f000-000000000001', 'Jogador sem autorização (exemplo)', 'Defesa', false, 2);

insert into public.board_members (person_id, position, term_label, sort_order)
values
  ('00000000-0000-4000-e000-000000000003', 'Presidente (exemplo)', 'Mandato (exemplo)', 1),
  ('00000000-0000-4000-e000-000000000004', 'Tesoureiro (exemplo)', 'Mandato (exemplo)', 2);

-- Eventos: dois futuros e um passado publicados; um futuro em rascunho
insert into public.events
  (slug, title, excerpt, body, starts_at, location_id, activity_id, cover_media_id, status, published_at)
values
  ('jogo-exemplo', 'CCDM recebe adversário a confirmar (exemplo)',
   'Texto de apresentação do jogo, escrito pela direção no painel (exemplo).',
   '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Informação do jogo (exemplo)."}]}]}',
   date_trunc('day', now()) + interval '5 days 15 hours', '00000000-0000-4000-b000-000000000001',
   '00000000-0000-4000-c000-000000000001', '00000000-0000-4000-a000-000000000002',
   'published', now() - interval '2 days'),
  ('ensaio-aberto-exemplo', 'Ensaio aberto do grupo de teatro (exemplo)', null, '{}',
   date_trunc('day', now()) + interval '11 days 21 hours 30 minutes', '00000000-0000-4000-b000-000000000002',
   '00000000-0000-4000-c000-000000000003', null, 'published', now() - interval '2 days'),
  ('torneio-passado-exemplo', 'Torneio de ténis de mesa (exemplo)', null, '{}',
   date_trunc('day', now()) - interval '20 days' + interval '10 hours', '00000000-0000-4000-b000-000000000002',
   '00000000-0000-4000-c000-000000000002', null, 'published', now() - interval '40 days'),
  ('evento-rascunho', 'Evento em rascunho (exemplo)', null, '{}',
   date_trunc('day', now()) + interval '3 days', null, null, null, 'draft', null);

-- Notícias: três publicadas, uma em rascunho e uma agendada para o futuro
insert into public.news (slug, title, excerpt, body, activity_id, cover_media_id, status, published_at)
values
  ('noticia-longa-exemplo',
   'Título de notícia propositadamente longo para verificar como o site se comporta com cento e vinte caracteres (exemplo)',
   'Resumo curto da notícia (exemplo).',
   '{"type":"doc","content":[
      {"type":"paragraph","content":[{"type":"text","text":"Primeiro parágrafo da notícia (exemplo)."}]},
      {"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Subtítulo (exemplo)"}]},
      {"type":"bulletList","content":[
        {"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Primeiro ponto (exemplo)"}]}]},
        {"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Segundo ponto (exemplo)"}]}]}
      ]},
      {"type":"paragraph","content":[{"type":"text","text":"Ligação de teste","marks":[{"type":"link","attrs":{"href":"javascript:alert(1)"}}]}]}
    ]}',
   '00000000-0000-4000-c000-000000000001', '00000000-0000-4000-a000-000000000002',
   'published', now() - interval '1 day'),
  ('tenis-de-mesa-exemplo', 'Ténis de mesa abre treinos a novos atletas (exemplo)', null, '{}',
   '00000000-0000-4000-c000-000000000002', '00000000-0000-4000-a000-000000000003',
   'published', now() - interval '6 days'),
  ('teatro-exemplo', 'Grupo de teatro prepara nova peça (exemplo)', null, '{}',
   '00000000-0000-4000-c000-000000000003', null, 'published', now() - interval '12 days'),
  ('noticia-rascunho', 'Notícia em rascunho (exemplo)', null, '{}', null, null, 'draft', null),
  ('noticia-agendada', 'Notícia agendada para o futuro (exemplo)', null, '{}', null, null,
   'published', now() + interval '10 days');

-- Galeria com as três fotografias
insert into public.galleries (id, slug, title, description, taken_on, cover_media_id, status, published_at)
values
  ('00000000-0000-4000-f000-000000000001', 'treinos-exemplo', 'Treinos e jogos (exemplo)',
   'Álbum de exemplo.', current_date - 15, '00000000-0000-4000-a000-000000000001',
   'published', now() - interval '10 days');

insert into public.gallery_items (gallery_id, media_id, position)
values
  ('00000000-0000-4000-f000-000000000001', '00000000-0000-4000-a000-000000000001', 1),
  ('00000000-0000-4000-f000-000000000001', '00000000-0000-4000-a000-000000000002', 2),
  ('00000000-0000-4000-f000-000000000001', '00000000-0000-4000-a000-000000000003', 3);

-- Páginas institucionais: história publicada, missão em rascunho
insert into public.pages (key, title, summary, body, status, published_at)
values
  ('historia', 'História (exemplo)', null,
   '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Texto da história do clube, escrito pela direção (exemplo)."}]}]}',
   'published', now() - interval '30 days'),
  ('missao', 'Missão (exemplo)', null, '{}', 'draft', null);

insert into public.contact_information (kind, label, value, url, sort_order)
values
  ('email', 'Email', 'email@exemplo.pt', 'mailto:email@exemplo.pt', 1),
  ('phone', 'Telefone', '000 000 000 (exemplo)', null, 2),
  ('address', 'Sede', 'Morada da sede (exemplo)', null, 3);
