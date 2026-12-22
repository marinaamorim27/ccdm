# Fase 3 (parte 2) — Site público ligado à base de dados: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Páginas públicas no estilo da proposta A, alimentadas pela base de dados (só conteúdo publicado), com formulário de contacto protegido.

**Architecture:**
- **Leitura:** em `src/lib/data/` (uma função por necessidade), com `'use cache'` + `cacheTag` + `cacheLife("minutes")` e um cliente Supabase **sem cookies** (chave pública, sujeito a RLS de visitante).
- **Apresentação:** em `src/components/site/` (partilhados) e `src/components/home/cartaz/`. Recebem objetos simples (os tipos de `src/lib/data/types.ts`).
- **Escrita:** o formulário escreve por Server Action com o cliente admin, depois das verificações.
- **Dados de exemplo:** só em `supabase/seed.sql` (local).

**Tech Stack:** Next.js 16.5 (Cache Components), Supabase JS 2, Zod 4, Tailwind 4, Vitest, Playwright, pgTAP.

**Spec:** `docs/superpowers/specs/2026-12-22-fase-3-site-publico-design.md` (e, para o estilo, `docs/superpowers/specs/2026-12-22-fase-3-propostas-pagina-inicial-design.md`).

## Global Constraints
- pt-PT. Datas em `Europe/Lisbon` (`src/lib/format/dates.ts`).
- Nenhum conteúdo institucional nos componentes. Em falta → "Informação em preparação." / "Sem … publicados."
- `operating_status` ≠ `ativa` nunca mostra "Em funcionamento" (`OPERATING_STATUS_LABEL`).
- Leituras públicas nunca usam `cookies()` nem o cliente admin.
- Texto formatado: só a lista de permissões; ligações só `https:` e `mailto:`.
- Contraste AA verificado por `tests/unit/contrast.test.ts`; emblema só nas secções claras, nas cores originais.
- Seed só local; tudo marcado "(exemplo)".

## Review Focus
1. Conteúdo em rascunho ou com `published_at` no futuro nunca aparece (lista, detalhe por slug, destaque da página inicial).
2. Slug inexistente ou de rascunho → 404 (não uma página vazia).
3. Texto formatado malicioso (`javascript:` em ligação, nó desconhecido, HTML em texto) → ignorado ou escapado.
4. Formulário: envio sem consentimento, com campo armadilha preenchido, demasiado rápido ou acima do limite → recusado com mensagem clara, sem gravar.
5. Base de dados vazia → todas as páginas respondem 200 com mensagens de vazio.

---

### Task 1: Cliente público, URLs de imagens e texto formatado
**Files:** Create `src/lib/supabase/public.ts`, `src/lib/media.ts`, `src/lib/richtext/render.tsx`, tests `tests/unit/media.test.ts`, `tests/unit/richtext.test.tsx`.

**Interfaces (produces):**
- `createPublicClient(): SupabaseClient<Database>`: chave pública, `persistSession: false`, sem cookies.
- `publicMediaUrl(path: string): string` → `${NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media-public/${encoded path}`.
- `type RichText = { type: "doc"; content?: RichNode[] }`.
- `RichTextView({ doc }: { doc: unknown }): ReactNode`:
  - nós permitidos: paragraph, heading (níveis 2–4; 1 → 2), bulletList, orderedList, listItem, blockquote, hardBreak, text;
  - marcas permitidas: bold, italic, link (`href` só `https:`/`mailto:`; senão o texto fica sem ligação; `rel="noopener noreferrer"` e `target="_blank"` para `https:`).

- [ ] **Step 1: Write the failing tests.**
  - `publicMediaUrl("a b/c.webp")` ends with `/media-public/a%20b/c.webp`.
  - Rendering `{type:"doc",content:[{type:"paragraph",content:[{type:"text",text:"<b>x</b>",marks:[{type:"link",attrs:{href:"javascript:alert(1)"}}]}]}]}` gives no `<a` and contains `&lt;b&gt;`.
  - An `https:` link becomes an `<a href="https://…" rel="noopener noreferrer"`.
  - `{type:"script"}` and `{type:"image"}` nodes render nothing.
  - A heading of level 1 renders `<h2`.
  - `null` or `{}` renders an empty string.
- [ ] **Step 2:** `npx vitest run tests/unit/media.test.ts tests/unit/richtext.test.tsx` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: cliente público, imagens e texto formatado seguro`.

### Task 2: Camada de leitura e dados de exemplo locais
**Files:**
- Create `src/lib/data/types.ts`, `src/lib/data/public.ts`.
- Modify `supabase/seed.sql`.
- Create `scripts/fotos-locais.mjs` (carrega as fotografias de `fotografias-locais/` para o Storage local, nos caminhos do seed).
- Test `tests/integration/public-data.test.ts`.

**Interfaces (produces), em `public.ts`.** Every function has `'use cache'`, `cacheLife("minutes")` and a `cacheTag` of its entity (`activities`, `events`, `news`, `galleries`, `pages`, `contacts`, `board`). It filters `status = published` and `published_at <= now` (RLS repeats this).
- `listActivities(): Promise<ActivitySummary[]>`, ordered by `sort_order`, then `name`.
- `getActivity(slug): Promise<ActivityDetail | null>`: inclui `schedules` (publicados; dia da semana em texto pt-PT), `teams` (ativas), `location`, `staff` (só pessoas públicas), `upcomingEvents`, `latestNews` (3 cada).
- `listUpcomingEvents(limit?: number)` and `listPastEvents(limit?: number)`; `getEvent(slug)`.
- `listNews(page: number, perPage = 12): Promise<{ items: NewsSummary[]; total: number }>`; `getNews(slug)`.
- `listGalleries()`; `getGallery(slug)` (itens por `position`).
- `getPage(key): Promise<PageDetail | null>`.
- `listContacts(): Promise<ContactItem[]>` (só `is_public`).
- `listBoard(): Promise<BoardMember[]>` (só pessoas públicas).
- `getHomeContent(): Promise<HomeContent>`: o destaque segue esta ordem, e os restantes campos vêm destas funções:
  1. o próximo evento;
  2. a última notícia;
  3. a página `apresentacao`;
  4. `{ kind: "intro", title: SITE_NAME, text: null }`.
- Types in `types.ts`:
  - `Photo` is `{ src, alt, width, height, credit? }`, built only from `media` rows with `bucket = 'media-public'` and `is_public`.
  - `HomeContent` moves here from `components/home/types.ts`. `intro.text` becomes `string | null`; `membership` keeps the fixed interface texts and the `/contactos?assunto=socio` link.

**Seed** (`supabase/seed.sql`). Everything has "(exemplo)" in the title or the value.
- Atividades:
  - publicadas: futebol sénior (ativa), ténis de mesa (ativa), teatro (ativa), atletismo (planeada);
  - em rascunho: futsal.
- Horários: dois horários publicados do futebol.
- Eventos: dois futuros e um passado publicados, e um futuro em rascunho.
- Notícias: três publicadas (uma com título de cerca de 120 caracteres) e uma em rascunho.
- Galerias: uma publicada, com três imagens.
- Páginas: `historia` publicada; `missao` em rascunho.
- Contactos: três públicos.
- Direção: dois cargos (um público, um não).
- Media: três linhas em `media-public`, `is_public`, com texto alternativo.
  - Caminhos: `exemplo/futebol-22.webp`, `exemplo/futebol-lance.webp` e `exemplo/tenis-de-mesa.webp`.
  - Os ficheiros são carregados por `npm run local:fotos`.

- [ ] **Step 1: Write the failing integration tests** (on the seeded local DB):
  - `listActivities()` has no "Futsal";
  - `getActivity("futsal")` is `null`;
  - `listUpcomingEvents()` has no draft event and is ordered by date;
  - `listNews(1).total === 3`;
  - `getPage("missao")` is `null`;
  - `listBoard()` has only the public member;
  - `getHomeContent().featured.kind === "event"`.

  Note: `'use cache'` outside Next is a no-op directive, so the functions run directly. `cacheTag`/`cacheLife` are mocked with `vi.mock("next/cache")`.
- [ ] **Step 2:** `npx supabase db reset && npm run test:integration` → FAIL.
- [ ] **Step 3:** Implement the types, functions, seed and script.
- [ ] **Step 4:** Run → PASS. Also `npx supabase test db` → PASS (o seed não pode quebrar os testes pgTAP).
- [ ] **Step 5:** Commit `feat: leitura de conteúdos publicados e dados de exemplo locais`.

### Task 3: Estrutura do site e página inicial real; limpeza das propostas
**Files:**
- Create `src/app/(site)/layout.tsx` (SiteHeader + SiteFooter com contactos da BD, dentro de Suspense onde preciso).
- Move `src/app/page.tsx` → `src/app/(site)/page.tsx` (HomeCartaz com `getHomeContent()`).
- Delete:
  - `src/app/propostas/`;
  - `src/components/home/jornal/`;
  - `scripts/preparar-fotos-propostas.mjs`, `scripts/capturas-propostas.mjs` → substituído por `scripts/capturas-site.mjs`;
  - as fontes da proposta B e o seu teste.
- Modify `src/app/fontes.ts`, `globals.css` (remove `--font-jornal*`), `src/lib/seo/robots.ts`, `next.config.ts`, `package.json` (scripts `local:fotos`, `capturas`, sem `propostas:fotos`), `tests/e2e/propostas.spec.ts` → `tests/e2e/site.spec.ts`.
- `HomeCartaz` stops rendering the header and footer, which move to the layout.
- **[Ruling a confirmar na execução]** `SiteHeader` night only. The B variant goes, so `tone` is removed if nobody else uses it.

- [ ] **Step 1: e2e (failing first):**
  - `/` has an `h1` with the title of the next seeded event;
  - the `h2` order is Atividades, Agenda, Notícias, Ser sócio, Contactos;
  - "Atletismo" shows "Planeada";
  - "Futsal" (rascunho) does not appear;
  - `/propostas` → 404.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Build + run → PASS, plus the menu and overflow tests moved to `/`.
- [ ] **Step 5:** Commit `feat: página inicial ligada à base de dados e remoção das propostas`.

### Task 4: Atividades
**Files:** `src/app/(site)/atividades/page.tsx`, `src/app/(site)/atividades/[slug]/page.tsx`, componentes em `src/components/site/` conforme necessário. `generateMetadata` com `seo_title`/`seo_description` ou título.
- [ ] e2e:
  - `/atividades` lists the 4 published activities with their state;
  - `/atividades/futebol-senior` shows the seeded schedules (day of the week in Portuguese), "Em funcionamento" and the body text;
  - `/atividades/atletismo` shows "Planeada" and no "Em funcionamento";
  - `/atividades/futsal` → 404.
- [ ] Run → FAIL → implement → PASS. Commit `feat: páginas de atividades`.

### Task 5: Agenda e notícias
**Files:** `src/app/(site)/agenda/page.tsx`, `agenda/[slug]/page.tsx`, `noticias/page.tsx` (`?pagina=N`), `noticias/[slug]/page.tsx`.
- [ ] e2e:
  - `/agenda` shows the 2 future events in order and, under "Eventos passados", the past one;
  - the draft event is absent;
  - `/agenda/<slug do rascunho>` → 404;
  - `/noticias` lists 3;
  - `/noticias/<longa>` renders the formatted body (heading and list from the seed);
  - `?pagina=99` shows "Sem notícias publicadas." and no error;
  - `/noticias/<rascunho>` → 404.
- [ ] Run → FAIL → implement → PASS. Commit `feat: agenda e notícias`.

### Task 6: Galeria, Sobre e Privacidade
**Files:** `src/app/(site)/galeria/page.tsx`, `galeria/[slug]/page.tsx`, `sobre/page.tsx`, `privacidade/page.tsx`.
- [ ] e2e:
  - `/galeria` lists the seeded album;
  - its page has 3 images, each with alt text;
  - `/sobre` shows the "História" section, shows "Informação em preparação." for mission and facilities, and lists only the public board member;
  - `/privacidade` without the published page shows "Informação em preparação.".
- [ ] Run → FAIL → implement → PASS. Commit `feat: galeria, sobre e privacidade`.

### Task 7: Contactos e formulário protegido
**Files:**
- `src/lib/contact/schema.ts` (Zod);
- `src/lib/contact/turnstile.ts`;
- `src/lib/contact/actions.ts` (`"use server"` `sendContactMessage(prev, formData)`);
- `src/app/(site)/contactos/page.tsx`, `src/components/site/contact-form.tsx` (client, `useActionState`);
- `src/lib/env.server.ts` (`TURNSTILE_SECRET_KEY`, `CONTACT_IP_SALT` opcionais fora de produção, obrigatórios em produção);
- `src/lib/env.ts` (`NEXT_PUBLIC_TURNSTILE_SITE_KEY` opcional);
- `.env.example`;
- tests `tests/unit/contact-schema.test.ts`, `tests/e2e/contactos.spec.ts`.

**Rules:**
- Campos: nome (1–120), email, telefone (opcional, ≤ 30), assunto (`geral|socio|parceria|atividade`), mensagem (10–5000), consentimento obrigatório, armadilha `website` vazia, `startedAt` (timestamp do servidor assinado com HMAC e `CONTACT_IP_SALT`, ≥ 3 s).
- Turnstile:
  - verificado no servidor quando há `TURNSTILE_SECRET_KEY`;
  - sem a chave, só é aceite fora de produção;
  - o widget só é carregado quando há chave pública.
- Limite: no máximo 3 mensagens por `ip_hash` na última hora (consulta com o cliente admin).
- Mensagens de erro em pt-PT. O sucesso substitui o formulário por "Mensagem enviada. A direção responde por email."
- `?assunto=socio` pré-seleciona "Ser sócio".

- [ ] **Step 1: Failing tests.**
  - Unit (schema):
    - rejeita sem consentimento;
    - rejeita a armadilha preenchida;
    - rejeita um email inválido;
    - aceite um válido;
    - `assunto` inválido → `geral`.
  - e2e:
    - o envio válido mostra o sucesso e grava (consulta com o cliente admin);
    - sem consentimento mostra o erro e não grava;
    - a armadilha preenchida não grava;
    - o 4.º envio na mesma hora é recusado;
    - `?assunto=socio` tem "Ser sócio" selecionado;
    - os contactos do seed estão visíveis.

  O tempo mínimo é reduzido nos testes por `CONTACT_MIN_SECONDS=0`, permitido só fora de produção.
- [ ] Run → FAIL → implement → PASS. Commit `feat: contactos e formulário protegido`.

### Task 8: Verificação, capturas e relatório
- [ ] `npm run format:check && npm run check && npx supabase test db && npm run test:integration && npm run build && E2E_SKIP_BUILD=1 npx playwright test` → tudo a passar. Também com a base **vazia** (`truncate` dos conteúdos num teste e2e dedicado, ou um teste de integração que verifica que todas as páginas respondem 200 sem dados). Escolher um e registar.
- [ ] `npm run local:fotos`, then `scripts/capturas-site.mjs` (todas as páginas, computador e telemóvel, saída em `capturas-site/`, ignorada pelo git). Rever e corrigir defeitos.
- [ ] Update `README.md`, `.env.example`, `docs/03-…` → new `docs/04-fase-3-site-publico.md` (report: o que foi feito, ficheiros, testes, problemas, configurações externas: chaves do Turnstile e `CONTACT_IP_SALT` no alojamento).
- [ ] Commit, push, send captures, report.
