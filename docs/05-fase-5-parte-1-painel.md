# CCDM — Fase 5, parte 1: painel, notícias, eventos e fotografias

Primeira de cinco partes do painel `/admin`. A direção já pode gerir notícias, eventos e fotografias, por
igual no telemóvel e no computador.

- Desenho: `docs/superpowers/specs/2026-12-22-fase-5-parte-1-painel-noticias-eventos-design.md`
- Plano: `docs/superpowers/plans/2026-12-22-fase-5-parte-1-painel-noticias-eventos.md`

## O que foi feito

### Base do painel

- **Moldura do painel.** Barra escura com o símbolo invertido, "CCDM · Gestão", "Ver site" e "Sair".
  - No computador há uma coluna lateral com o nome e a função de quem entrou.
  - No telemóvel há um botão "Menu".
- **Início.** Atalhos "Nova notícia" e "Novo evento" e a lista do que foi editado recentemente.
- **Listas.** São tabelas no computador e cartões no telemóvel, com 20 por página.
  - Pesquisa pelo título e filtro por estado: Rascunho, Retirado, Agendado ou Publicado.
  - Nos eventos há também o filtro "Próximos" / "Passados".
- **Proteção de cada página e ação.**
  - Cada página chama `requireStaff("editor")`.
  - Cada Server Action chama `actionGuard`.
  - Todas as escritas usam a sessão de quem está a trabalhar, por isso o RLS aplica-se sempre.

### Notícias e eventos

- **Formulários.**
  - Notícia: título, resumo, texto formatado, fotografia de capa e atividade.
  - Evento: o mesmo, mais quando (início, fim e "dia inteiro") e onde (local da lista ou escrito à mão).
- **Editor de texto (Tiptap).**
  - Ferramentas: negrito, itálico, título, subtítulo, listas, citação e ligação.
  - As ligações só aceitam `https://` e `mailto:`.
  - O servidor volta a validar o texto antes de gravar e deita fora tudo o que não estiver na lista
    permitida.
- **Botões de publicação**, fixos no fundo do ecrã:
  - "Guardar rascunho" ou "Guardar alterações";
  - "Publicar";
  - "Agendar…", com o aviso de que a fotografia de capa fica pública a partir desse momento;
  - "Retirar do site", que volta a rascunho e guarda a data de publicação original.
- **Endereço.** É criado a partir do título. Quando já existe, o novo fica com `-2`, `-3`, … Pode ser
  mudado em "Mais opções".
- **Erros.** Aparecem junto ao campo e o que foi escrito não se perde. Se a sessão terminou a meio, aparece
  a mensagem para entrar noutro separador e voltar a guardar, e o texto fica no formulário.
- **Eliminar.**
  - O botão só aparece a quem pode eliminar: o autor ou a direção.
  - O servidor e o RLS recusam a eliminação a quem não pode, mesmo que o botão seja forçado na página.
- **Site sempre atualizado.** Ao gravar, o site público é atualizado logo: `/noticias`, `/agenda`, a página
  inicial e as páginas das atividades.

### Fotografias

- **Carregar.** O browser reduz a fotografia (até 2560 px) e envia-a diretamente para o armazenamento
  privado. O servidor depois:
  - confirma pelo conteúdo que é JPEG, PNG, WebP, AVIF ou HEIC, com até 15 MB;
  - roda a imagem conforme a câmara;
  - guarda um WebP com até 2000 px, sem localização nem outros metadados;
  - cria uma miniatura de 400 px, usada só no painel.
- **Biblioteca** (`/admin/fotografias`).
  - Pesquisa pelo texto alternativo.
  - Em cada fotografia pode-se editar o texto alternativo, a legenda e o crédito, e ver onde está a ser
    usada.
  - Não se pode eliminar uma fotografia em uso: aparece a lista dos conteúdos que a usam.
- **Escolher a capa.** Nos formulários pode-se carregar uma fotografia nova ou escolher da biblioteca.
- **Visibilidade.** Uma fotografia só passa para o armazenamento público quando é usada em conteúdo
  publicado ou agendado. Sai de lá quando deixa de o ser, incluindo quando é usada em várias notícias.

## Ficheiros principais

| Onde | O quê |
|---|---|
| `src/app/admin/(painel)/` | Páginas do painel: início, notícias, eventos, fotografias |
| `src/components/admin/` | Moldura, listas, campos, editor de texto, botões de publicação, fotografias, formulários |
| `src/lib/admin/content-form.ts` | Botões → estado (`publicationPatch`) e peças de validação comuns |
| `src/lib/admin/news/`, `src/lib/admin/events/` | Validação, leituras e Server Actions de cada secção |
| `src/lib/admin/media/` | Processamento (`sharp`), envio, visibilidade, biblioteca |
| `src/lib/admin/list.ts`, `slug.ts`, `slug-db.ts`, `status.ts` | Listas, endereços e estados |
| `src/lib/richtext/schema.ts` | Validação do texto formatado no servidor |
| `src/proxy.ts` | Deixa as Server Actions responderem elas próprias à sessão terminada |

## Testes (todos a passar a 22/12/2026)

| Comando | Resultado |
|---|---|
| `npm run format:check` | sem diferenças |
| `npm run check` (tipos, lint, unitários) | 154 testes |
| `npx supabase test db` (RLS, pgTAP) | 75 testes |
| `npm run test:integration` | 35 testes (inclui o percurso completo das fotografias) |
| `npm run build` | sem erros |
| `npm run test:e2e` | 121 a passar; 29 saltados de propósito (os que gravam dados correm num só projeto) |

Testes novos de ponta a ponta:
- `admin-painel`
- `admin-fotografias`
- `admin-noticias`
- `admin-eventos`

Cobrem também os pontos de risco do plano:
- um ficheiro que não é imagem;
- uma fotografia usada em duas notícias;
- títulos repetidos;
- eliminar uma fotografia em uso;
- a sessão terminada a meio.

As capturas do painel (computador e telemóvel) estão em `capturas-site/` e foram revistas.

## Problemas encontrados e como ficaram

- **Testes antigos que dependiam de uma base vazia.** Dois testes falhavam por haver dados de outros testes
  na base local:
  - o pgTAP das mensagens de contacto;
  - a contagem de notícias publicadas.

  O teste de contactos passou a apagar as mensagens que cria, e os dois testes passaram a contar só os
  seus próprios dados.
- **Envio de uma Server Action sem sessão.** O `proxy` redirecionava estes pedidos para a página de
  entrada, e o formulário perdia o texto. Agora o `proxy` deixa-os passar; a própria ação responde "A
  sessão terminou…". A ação continua a verificar a sessão e o RLS continua a aplicar-se.
- **Página interativa antes do tempo.** Num telemóvel lento, a fotografia escolhida antes de a página ficar
  interativa perdia-se. O carregador agora lê-a quando arranca.
- **Avisos "upstream image response failed … 400" durante o e2e.** São só do ambiente de testes: a limpeza
  apaga diretamente notícias e fotografias que a cache do site ainda mostrava. Não acontece com o painel,
  que atualiza a cache ao gravar ou eliminar.
- **Data no formato inglês nas capturas.** O campo de data aparece como "mm/dd/yyyy" porque o browser das
  capturas está em inglês; num browser em português aparece dia/mês/ano.

## Configuração externa

Nenhuma nova. Continua pendente a mesma da Fase 3, antes de publicar:
- `CONTACT_FORM_SECRET`;
- Turnstile;
- Resend;
- domínio.

## O que fica para as partes seguintes

| Parte | Conteúdo |
|---|---|
| 2 | Atividades, equipas, horários, resultados, pessoas, direção e locais |
| 3 | Galerias |
| 4 | Páginas, contactos, mensagens e história |
| 5 | Utilizadores e convites |

Fica também para a Fase 6: a pré-visualização e a atualização automática do site quando chega a hora de
uma publicação agendada. Hoje, essa atualização acontece no máximo dentro do tempo de cache das páginas.
