# Fase 5, parte 4 — Páginas, contactos, mensagens e histórico: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for
> tracking.

**Objetivo:** a Direção passa a gerir no painel as cinco páginas fixas do site, os contactos e as mensagens
do formulário, e a consultar o histórico de alterações. As mensagens com mais de 12 meses são eliminadas
automaticamente.

**Arquitetura:**
- **Reaproveita o que existe:**
  - os padrões das notícias: `parseNewsForm`, `publicationPatch`, `PublishControls`, `RichTextEditor`,
    `PhotoPicker` e `syncMediaVisibility`;
  - os padrões da parte 2: `InlineEditor`, `MoveButtons`, `moveRow`, `ConfirmDelete`, `EntityFormState`;
  - o envio forçado dos e2e: `captureAction` / `replayAction`.
- **O RLS já existe:** `pages` e `contact_information` só são alterados pela Direção; `contact_messages` e
  `audit_logs` só são lidos pela Direção.
- **Uma migração nova:** `pg_cron` e a função de eliminação automática das mensagens.
- Lógica pura (esquemas, ligações, dicionário do histórico) em módulos sem `server-only`, testados com
  Vitest; consultas e ações em `src/lib/admin/<secção>/`.

**Tecnologia:** Next.js 16 (App Router, `cacheComponents`), Supabase (Postgres, RLS, `pg_cron`), Zod,
Vitest, Playwright, pgTAP.

**Spec:** `docs/superpowers/specs/2026-12-22-fase-5-parte-4-paginas-contactos-mensagens-historico-design.md`

## Restrições globais

- Interface e mensagens em português europeu; sem termos técnicos à vista.
- Nunca escrever conteúdos institucionais nos componentes (os nomes das cinco páginas e onde aparecem são
  textos de interface).
- Autorização em três camadas, todas as secções **só da Direção**:
  - menu com `minRole: "direcao"`;
  - `requireStaff("direcao")` em cada página;
  - `actionGuard("direcao")` nas ações com estado; `requireStaff("direcao")` nas ações de formulário sem
    estado (regra já usada em `moveTeam` e nas galerias);
  - RLS no Postgres (já existe).
- O cliente `src/lib/supabase/admin.ts` não se usa nesta parte.
- Dados pessoais das mensagens nunca no histórico nem no site.
- Textos fixos (verbatim do spec):
  - "As mensagens são eliminadas automaticamente 12 meses depois de chegarem."
  - estados das páginas: "Publicada", "Rascunho", "Agendada", "Ainda não escrita";
  - estados das mensagens: "Nova", "Lida", "Respondida", "Arquivada";
  - responder: assunto "Re: <assunto>".
- Limites: resumo 300; título para pesquisa 70; descrição para pesquisa 160; contacto nome 80, valor 300,
  ligação 500; 30 mensagens por página; 50 registos do histórico por página.
- Cache: páginas invalidam `pages` e `page:<chave>`; contactos invalidam `contacts`.
- Antes de concluir: `npm run check`, `npm run build` e `npm run test:e2e`.
- Testes e2e que gravam dados correm só no projeto `desktop` e limpam só o que criaram.
- O Supabase local corre no Docker deste ambiente na nuvem (portas 643xx). Se estiver parado:
  `(dockerd > <scratchpad>/dockerd.log 2>&1 &)` e `npx supabase start`.

## Pontos a rever (o que os testes não cobrem diretamente)

1. **Prefetch da mensagem.** O Next pode pedir a página antes de a pessoa clicar; isso não pode marcar a
   mensagem como lida. Coberto: a marcação só acontece no cliente (Task 4); o e2e verifica que a lista
   continua a mostrar "Nova" depois de a caixa de entrada ser vista com a ligação no ecrã.
2. **Contacto antigo com valor que hoje não passaria na validação** (por exemplo "000 000 000 (exemplo)").
   Editar mostra o erro junto ao campo e não apaga nada. Teste unitário de `parseContactForm` (Task 1).
3. **Página "ainda não escrita" gravada duas vezes ao mesmo tempo.** A chave é única; a segunda gravação
   passa a atualizar. Coberto: `savePage` faz `upsert` por `key` (Task 2).
4. **Histórico com um campo novo que o dicionário não conhece.** Mostra "Outro campo: alterado", nunca o
   nome técnico. Teste unitário (Task 5).
5. **`pg_cron` indisponível no projeto de produção.** A migração falharia ao publicar. Coberto: o relatório
   regista que a extensão tem de estar ativa no Supabase de produção (Task 6).

---

### Task 1: Menu e regras puras (páginas, contactos, mensagens)

**Files:**
- Modify: `src/lib/admin/nav.ts`
- Create:
  - `src/lib/admin/pages/catalog.ts`
  - `src/lib/admin/pages/schema.ts`
  - `src/lib/admin/contacts/schema.ts`
  - `src/lib/admin/messages/rules.ts`
- Test:
  - `tests/unit/admin-nav.test.ts` (atualizar)
  - `tests/unit/pages-catalog.test.ts`, `tests/unit/page-schema.test.ts`
  - `tests/unit/contact-schema.test.ts`, `tests/unit/message-rules.test.ts`

**Interfaces:**
- Produces:
  - `ADMIN_NAV` com, depois de "Direção": Páginas (`/admin/paginas`), Contactos (`/admin/contactos`),
    Mensagens (`/admin/mensagens`), Histórico (`/admin/historico`), todos `minRole: "direcao"`.
  - `type PageKey = "historia" | "missao" | "instalacoes" | "privacidade" | "apresentacao"`;
    `PAGE_CATALOG: readonly { key: PageKey; name: string; where: string }[]` por esta ordem, com os nomes e
    os "onde aparece" da tabela do spec; `isPageKey(v: unknown): v is PageKey`;
    `pagePublicPath(key: PageKey): string` → `/sobre#historia`, `/sobre#missao`, `/sobre#instalacoes`,
    `/privacidade`, `/`.
  - `PAGE_FIELDS = title, summary, body, cover_media_id, seo_title, seo_description, schedule_date,
    schedule_time`; `PageValues`; `parsePageForm(fd): PageParse` (mesma forma de `NewsParse`): `titleField`,
    `summary` com `optionalText(300, "O resumo tem no máximo 300 caracteres.")`, `bodyField`,
    `optionalId("Escolha outra fotografia.")`, SEO com as mensagens de `gallerySchema`.
  - `CONTACT_KINDS = ["email","phone","address","social","hours","other"]`; `CONTACT_KIND_LABEL`
    (Email, Telefone, Morada, Rede social, Horário, Outro); `CONTACT_FIELDS = kind, label, value, url,
    is_public`; `ContactValues`; `ContactData = { kind; label; value; url: string | null; is_public: boolean }`;
    `parseContactForm(fd): FormParse<ContactData, …>` (usa `parseWith` de `fields.ts`).
  - `MESSAGE_STATUS_LABEL` (`novo: "Nova"`, `lido: "Lida"`, `respondido: "Respondida"`,
    `arquivado: "Arquivada"`); `messageStatusPatch(status, actorId: string, now: Date)` →
    `{ status, handled_by, handled_at }` (actor e data só em respondido/arquivado; `null` nos outros);
    `messageExcerpt(text: string, max = 90): string` (espaços colapsados, corta com "…");
    `replyMailto(email: string, subjectLabel: string): string`; `inboxStatusParam(v): MessageStatus | ""`
    (`""` = todas exceto arquivadas); `MESSAGES_PER_PAGE = 30`.

- [ ] **Step 1: Escrever os testes que falham.** Casos com os valores exatos:
  - nav: um editor não vê as quatro secções; a Direção vê-as por esta ordem depois de "Direção".
  - catálogo: 5 chaves por ordem; `isPageKey("sobre")` é `false`; `pagePublicPath("privacidade")` é
    `/privacidade`.
  - página: título vazio → "Escreva o título."; resumo com 301 caracteres → erro do resumo; agendar sem data
    → erro em `schedule_date` (igual às notícias).
  - contacto:
    - email `geral@exemplo.pt` → `url: "mailto:geral@exemplo.pt"`; `geral@` → erro em `value`
      "Escreva um email válido.";
    - telefone `+351 912 345 678` → `url: "tel:+351912345678"`; `000 000 000 (exemplo)` → erro em `value`
      "Escreva só algarismos e espaços, com + no início se for internacional.";
    - rede social sem ligação → erro em `url` "Escreva a ligação da rede social."; com
      `http://x.pt` → "A ligação tem de começar por https://.";
    - morada e horário: `url` escrita é ignorada (`null`);
    - outro: ligação opcional; se escrita, tem de ser `https://`;
    - tipo `fax` → erro em `kind` "Escolha um tipo da lista."; nome vazio → "Escreva o nome."; nome com 81 →
      "O nome tem no máximo 80 caracteres."; valor vazio → "Escreva o valor.";
    - `is_public` ausente → `false`; `"on"` → `true`.
  - mensagens: `messageStatusPatch("respondido", id, now)` tem `handled_by: id` e `handled_at:
    now.toISOString()`; `"lido"` tem ambos `null`; `messageExcerpt("a\n\n b", 90)` → `"a b"`; texto de 200
    caracteres → 90 caracteres terminados em "…"; `replyMailto("a@b.pt", "Ser sócio")` →
    `mailto:a@b.pt?subject=Re%3A%20Ser%20s%C3%B3cio`; `inboxStatusParam("x")` → `""`.
- [ ] **Step 2:** Run `npx vitest run tests/unit` — Expected: FAIL nos ficheiros novos (módulos em falta).
- [ ] **Step 3: Implementar** os quatro módulos e o menu.
- [ ] **Step 4:** Run `npx vitest run tests/unit && npx tsc --noEmit` — Expected: PASS.
- [ ] **Step 5: Commit** — "feat(admin): menu e regras das páginas, contactos e mensagens".

### Task 2: Páginas

**Files:**
- Create:
  - `src/lib/admin/pages/queries.ts`, `src/lib/admin/pages/actions.ts`
  - `src/components/admin/page-form.tsx`
  - `src/app/admin/(painel)/paginas/page.tsx`, `src/app/admin/(painel)/paginas/[chave]/page.tsx`
- Modify:
  - `src/lib/admin/media/visibility.ts` (`ADMIN_PATH.pages = "/admin/paginas"`; na consulta das páginas
    selecionar também `key` e usar a chave no `href`)
  - `supabase/tests/database/02_conteudos_test.sql`
- Test: `tests/e2e/admin-paginas.spec.ts`

**Interfaces:**
- Consumes: Task 1 (`PAGE_CATALOG`, `isPageKey`, `parsePageForm`, `pagePublicPath`).
- Produces:
  - `listPagesAdmin(supabase): Promise<{ key; name; where; display: DisplayStatus | "por-escrever" }[]>`
    (as cinco, sempre, por ordem do catálogo);
  - `getPageAdmin(supabase, key: PageKey): Promise<{ id: string | null; values: PageValues; body;
    cover: PhotoOption | null; display: DisplayStatus | null; publishedLabel: string | null }>`;
  - `savePage(_, fd): Promise<ContentFormState<PageValues>>` — campo escondido `key`, validado com
    `isPageKey`; `upsert` por `key` com `publicationPatch(intent, current, scheduleIso, now)`;
    `syncMediaVisibility` da capa antiga e nova; `refreshTags("pages", \`page:${key}\`)`.

- [ ] **Step 1: pgTAP** em `02_conteudos_test.sql`, na secção do editor: `'o editor não altera uma página'`
  (update de `pages` não muda nada) e `'o editor não cria um contacto'` (insert em `contact_information`
  lança erro de RLS); na secção do editor: `'o editor não lê mensagens'` e `'o editor não lê o histórico'`
  (contagens 0). Run `npx supabase test db` — Expected: PASS (o RLS já existe; os testes protegem-no).
- [ ] **Step 2: e2e que falham** (`admin-paginas.spec.ts`):
  1. "a Direção escreve e publica a Instalações e ela aparece em Sobre" — usa a chave `instalacoes` (não
     existe nos dados de exemplo); a lista mostra "Ainda não escrita"; depois de publicar, `/sobre` mostra o
     texto escrito dentro da região "Instalações"; no fim o teste apaga a linha `instalacoes`.
  2. "Retirar do site volta a pendente" — a mesma página, "Retirar do site", e `/sobre` volta ao texto
     pendente.
  3. "o editor não vê Páginas e o envio forçado é recusado" — o menu do editor não tem "Páginas";
     `/admin/paginas` redireciona com "A sua função não permite aceder a essa página."; a Direção captura
     "Guardar" da `missao` com outro título; o editor repete e o título não muda; a Direção repete e muda; o
     teste repõe o título original.
  4. "360 px sem deslocação horizontal" na lista e na edição.

  Os testes 1 e 2 correm em série (`test.describe.serial`) porque partilham a chave.
- [ ] **Step 3:** Run `npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-paginas.spec.ts`
  — Expected: FAIL (as rotas não existem).
- [ ] **Step 4: Implementar** consultas, ação, formulário (o `NewsForm` sem atividade nem endereço, com
  "Mais opções" para SEO) e as duas páginas. Chave fora do catálogo → `notFound()`. A lista é uma tabela
  simples com o nome, "Onde aparece" e o estado.
- [ ] **Step 5:** Run o comando do Step 3 — Expected: PASS.
- [ ] **Step 6: Commit** — "feat(admin): páginas institucionais".

### Task 3: Contactos

**Files:**
- Create:
  - `src/lib/admin/contacts/queries.ts`, `src/lib/admin/contacts/actions.ts`
  - `src/components/admin/contact-form.tsx`
  - `src/app/admin/(painel)/contactos/page.tsx`
- Modify: `src/lib/admin/order-db.ts` (`OrderedTable` inclui `"contact_information"`)
- Test: `tests/e2e/admin-contactos.spec.ts`

**Interfaces:**
- Consumes: Task 1 (`parseContactForm`, `CONTACT_KIND_LABEL`, `CONTACT_KINDS`).
- Produces:
  - `listContactsAdmin(supabase): Promise<ContactRow[]>` com `id, kind, label, value, url, is_public`, por
    `sort_order` e `label`;
  - `saveContact(_, fd): Promise<EntityFormState<ContactValues>>` — sem `id` cria no fim
    (`sort_order` = maior + 10); com `id` atualiza;
  - `moveContact(fd): Promise<void>` com `moveRow(supabase, "contact_information", null, id, direction)`;
  - `deleteContact(_, fd): Promise<DeleteState>`;
  - todas chamam `refreshTags("contacts")` depois de gravar.

- [ ] **Step 1: e2e que falham:**
  1. "a Direção cria um telefone e ele aparece em Contactos com ligação" — no site, a ligação tem
     `href="tel:+351912345678"`.
  2. "Subir põe o contacto antes do anterior" — dois contactos novos; depois de "Subir", a ordem no site
     troca.
  3. "Esconder do site faz desaparecer o contacto" — desmarcar "Mostrar no site"; o painel mostra "Escondido
     do site"; `/contactos` deixa de o mostrar.
  4. "um telefone com letras é recusado e o texto fica" — "Escreva só algarismos…" junto ao campo e o valor
     escrito continua no campo.
  5. "o editor não vê Contactos e o envio forçado é recusado" (padrão da Task 2).
  6. 360 px.
  Os contactos de teste têm o marcador do ficheiro no nome e são apagados no fim.
- [ ] **Step 2:** Run `npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-contactos.spec.ts`
  — Expected: FAIL.
- [ ] **Step 3: Implementar.** Formulário: Tipo (`SelectField`), Nome, Valor, Ligação (com a ajuda "Só para
  redes sociais e outros. Começa por https://."), "Mostrar no site" (`CheckboxField`, ligado num contacto
  novo). Lista com `InlineEditor`, `MoveButtons` e `ConfirmDelete`, e um `InlineEditor` aberto para
  "Novo contacto" no fim.
- [ ] **Step 4:** Run o comando do Step 2 — Expected: PASS.
- [ ] **Step 5: Commit** — "feat(admin): contactos".

### Task 4: Mensagens e eliminação automática

**Files:**
- Create:
  - `supabase/migrations/<data>_mensagens_eliminacao_automatica.sql` (com `npx supabase migration new
    mensagens_eliminacao_automatica`)
  - `src/lib/admin/messages/queries.ts`, `src/lib/admin/messages/actions.ts`
  - `src/components/admin/mark-read.tsx`
  - `src/app/admin/(painel)/mensagens/page.tsx`, `src/app/admin/(painel)/mensagens/[id]/page.tsx`
- Modify:
  - `src/app/admin/(painel)/page.tsx` (aviso "N mensagens novas" só para a Direção, com N > 0; "1 mensagem
    nova" no singular)
  - `supabase/tests/database/` (novo ficheiro `04_mensagens_test.sql`)
- Test: `tests/integration/messages.test.ts`, `tests/e2e/admin-mensagens.spec.ts`

**Interfaces:**
- Consumes: Task 1 (`MESSAGE_STATUS_LABEL`, `messageStatusPatch`, `messageExcerpt`, `replyMailto`,
  `inboxStatusParam`, `MESSAGES_PER_PAGE`), `SUBJECTS` de `src/lib/contact/schema.ts`.
- Produces:
  - SQL: `create extension if not exists pg_cron with schema pg_catalog;`
    `private.purge_old_contact_messages() returns integer` (`security definer`, `search_path = ''`, apaga
    `created_at < now() - interval '12 months'`, devolve quantas), sem `execute` para `public`, `anon` e
    `authenticated`; `cron.schedule('ccdm-eliminar-mensagens-antigas', '15 3 * * *', 'select
    private.purge_old_contact_messages()')`.
  - `listMessages(supabase, { status, subject, page }): Promise<{ items: MessageRow[]; totalPages }>`;
    `getMessage(supabase, id)`; `countNewMessages(supabase): Promise<number>`.
  - `markMessageRead(id: string): Promise<void>` — só muda `novo` → `lido`;
  - `setMessageStatus(fd): Promise<void>` — campos `id` e `status`, com `messageStatusPatch`, depois
    `refresh()`;
  - `deleteMessage(_, fd): Promise<DeleteState>` → `redirect("/admin/mensagens?eliminada=1")`.
  - `<MarkRead id />` (cliente): chama `markMessageRead` uma vez num `useEffect` e depois
    `router.refresh()`.

- [ ] **Step 1: pgTAP** (`04_mensagens_test.sql`): insere três mensagens (13 meses, 11 meses, hoje);
  `purge_old_contact_messages()` devolve 1 e ficam as outras duas; `has_function_privilege('anon', …,
  'execute')` e o mesmo para `authenticated` são `false`; existe um trabalho em `cron.job` com o nome
  `ccdm-eliminar-mensagens-antigas`. Run `npx supabase test db` — Expected: FAIL (função em falta).
- [ ] **Step 2: Escrever a migração.** Run `npx supabase db reset` e `npx supabase test db` — Expected: PASS.
- [ ] **Step 3: Integração** (`messages.test.ts`): uma mensagem inserida pelo servidor e depois marcada
  "Respondida" pela Direção gera registos no histórico cujo `changes` não contém o nome, o email nem o
  texto da mensagem. Run `npm run test:integration` — Expected: PASS (protege a regra existente).
- [ ] **Step 4: e2e que falham** (`admin-mensagens.spec.ts`; as mensagens são inseridas com
  `adminClient()` com o marcador do ficheiro no nome e apagadas no fim):
  1. "a caixa de entrada mostra a nova mensagem e abri-la marca como lida" — a lista mostra "Nova"; depois de
     abrir, voltar à lista mostra "Lida".
  2. "a lista não marca como lida sozinha" — ver a lista (com a ligação visível) e esperar 2 s; na base de
     dados continua `novo`.
  3. "Responder abre o email com o assunto" — a ligação tem `href` igual a `replyMailto(email, assunto)`.
  4. "Arquivar tira a mensagem da caixa por omissão" — aparece com o filtro "Arquivadas"; na base de dados
     `handled_by` é a Direção.
  5. "Eliminar apaga a mensagem" — a linha deixa de existir.
  6. "o editor não vê Mensagens e o envio forçado é recusado" — a Direção captura "Arquivar"; o editor
     repete e o estado não muda; a Direção repete e muda.
  7. "o início do painel mostra as mensagens novas à Direção e não ao editor".
  8. 360 px.
- [ ] **Step 5:** Run `npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-mensagens.spec.ts`
  — Expected: FAIL.
- [ ] **Step 6: Implementar.** A mensagem mostra o texto como texto simples (`whitespace-pre-line`, sem
  HTML) e a nota fixa dos 12 meses. Filtros com `<select>` de estado e de assunto e botão "Filtrar", como
  `ListFilters`. Paginação com `Pagination`.
- [ ] **Step 7:** Run o comando do Step 5 — Expected: PASS.
- [ ] **Step 8: Commit** — "feat(admin): mensagens do formulário e eliminação automática".

### Task 5: Histórico

**Files:**
- Create:
  - `src/lib/admin/history/labels.ts`
  - `src/lib/admin/history/queries.ts`
  - `src/app/admin/(painel)/historico/page.tsx`
- Test: `tests/unit/history-labels.test.ts`, `tests/e2e/admin-historico.spec.ts`

**Interfaces:**
- Consumes: `ADMIN_PATH`-style mapeamento próprio (não importa `visibility.ts`); `formatNewsDate` e
  `isoToLisbonInput` para datas.
- Produces:
  - `AUDITED_TABLES` (as 18 tabelas do trigger em `20261221175300_historico.sql`); `TABLE_LABEL:
    Record<AuditedTable, { noun: string; article: "o" | "a" }>` (os nomes do spec; `profiles` → "perfil",
    `gallery_items` → "fotografia da galeria", `media` → "fotografia");
  - `describeEntry({ action, table, label }): string` → por exemplo `"publicou a notícia «Festa»"`,
    `"alterou o contacto «Email»"`, `"eliminou a mensagem «Mensagem (geral)»"`,
    `"mudou a função de «Maria»"`;
  - `FIELD_LABEL: Record<string, string>` (pelo menos: title, name, label, value, summary, excerpt, body,
    status, published_at, starts_at, ends_at, taken_on, description, slug, kind, url, is_public,
    sort_order, cover_media_id, position, caption, alt_text, role, is_active, full_name, subject,
    handled_by, handled_at, seo_title, seo_description, location_id, activity_id, event_id, team_id,
    weekday, start_time, end_time);
  - `formatChange(field: string, change: unknown): { label: string; text: string }` — `label` é
    `FIELD_LABEL[field] ?? "Outro campo"`; `text`:
    - `"alterado"` (já resumido pela base de dados) → `"alterado"`;
    - `{ antes, depois }` com valores simples → `"<antes> → <depois>"`, com `null` como "vazio",
      booleanos "sim"/"não", estados (`draft` "rascunho", `published` "publicado", `archived` "retirado",
      `novo`… pelos rótulos das mensagens), datas ISO formatadas em Lisboa, e texto com mais de 120
      caracteres → "alterado";
    - identificadores (UUID) ou campo desconhecido → "alterado".
  - `adminHref(table, recordId, action): string | null` — `null` em `delete`; `news` → `/admin/noticias/<id>`,
    `events`, `galleries`, `activities`, `people`, `results` → as suas páginas; `pages` → `/admin/paginas`;
    `contact_information` → `/admin/contactos`; `contact_messages` → `/admin/mensagens/<id>`; o resto
    `null`.
  - `listHistory(supabase, { page, actor, table }): Promise<{ items: HistoryItem[]; totalPages }>` com
    `actor:profiles!audit_logs_actor_id_fkey(full_name)`; `actor` aceita um UUID ou `"sistema"`
    (`actor_id is null`); `historyActors(supabase)` para o filtro.

- [ ] **Step 1: Testes unitários que falham** com os exemplos das Interfaces, e: cada tabela de
  `AUDITED_TABLES` tem rótulo; `formatChange("cover_media_id", {antes: uuid, depois: uuid})` →
  `{ label: "Fotografia", text: "alterado" }`; `formatChange("coluna_nova", {antes: 1, depois: 2})` →
  `{ label: "Outro campo", text: "alterado" }`; `formatChange("is_public", {antes: true, depois: false})`
  → `"sim → não"`; `formatChange("status", {antes: "draft", depois: "published"})` →
  `"rascunho → publicado"`.
- [ ] **Step 2:** Run `npx vitest run tests/unit/history-labels.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implementar `labels.ts`.** Run o Step 2 — Expected: PASS.
- [ ] **Step 4: e2e que falham** (`admin-historico.spec.ts`):
  1. "o histórico mostra a alteração de um contacto em português" — a Direção cria e altera um contacto de
     teste pelo painel; o histórico mostra "<nome da Direção> alterou o contacto «…»"; "Ver o que mudou"
     mostra "Valor: … → …"; nenhum texto `contact_information`, `value` ou `{` à vista.
  2. "o filtro por pessoa mostra só as alterações dessa pessoa".
  3. "o editor não vê Histórico" — sem a entrada no menu e `/admin/historico` redireciona.
  4. 360 px.
- [ ] **Step 5:** Run `npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-historico.spec.ts`
  — Expected: FAIL.
- [ ] **Step 6: Implementar** consultas e página: lista com data e hora, pessoa (ou "Sistema"), frase de
  `describeEntry` com ligação de `adminHref`, e `<details>` "Ver o que mudou" só nas alterações com campos.
  Filtros por pessoa e por tipo, 50 por página.
- [ ] **Step 7:** Run o comando do Step 5 — Expected: PASS.
- [ ] **Step 8: Commit** — "feat(admin): histórico de alterações".

### Task 6: Verificação completa, capturas e relatório

**Files:**
- Create: `docs/08-fase-5-parte-4-paginas-contactos-mensagens-historico.md`, com a estrutura de
  `docs/07-fase-5-parte-3-galerias.md`.

- [ ] **Step 1: Verificação completa**, cada comando com o seu log: `npm run format:check`, `npm run check`,
  `npx supabase test db`, `npm run test:integration`, `npm run build`, `npm run test:e2e` duas vezes.
  Expected: tudo passa; os saltados são só os de escrita no projeto `telemovel` e os cinco só do telemóvel.
- [ ] **Step 2: Capturas** a 360 px e no computador de `/admin/paginas`, `/admin/paginas/historia`,
  `/admin/contactos`, `/admin/mensagens` (com uma mensagem de teste), uma mensagem aberta e
  `/admin/historico`, com `scripts/capturas-site.mjs` e uma conta temporária da Direção. Apagar no fim a
  conta, a mensagem e o que tiver sido criado. Rever as capturas.
- [ ] **Step 3: Relatório e commit** — "docs: relatório da Fase 5, parte 4". Na configuração externa: ativar
  a extensão `pg_cron` no Supabase de produção antes de aplicar a migração.

## Notas finais

- **Ordem das tarefas:** a Task 1 vem primeiro; as Tasks 2–4 dependem dela e não umas das outras; a Task 5
  usa as rotas das Tasks 2–4 nas ligações; a Task 6 é a última.
- **Fora do plano, como diz o spec:** páginas novas, aviso por email, responder de dentro do painel,
  pré-visualização, prazo de conservação do histórico, utilizadores e convites.
