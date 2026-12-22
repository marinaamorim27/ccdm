# Fase 6 — Ligação painel ↔ site: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for
> tracking.

**Objetivo:** pré-visualizar rascunhos na página pública real, melhorar o SEO, avisar a Direção por email
das mensagens novas e provar que as publicações agendadas aparecem sozinhas.

**Arquitetura:**
- **Pré-visualização:** usa o Draft Mode do Next e só abre com sessão da equipa.
  - Os leitores de pré-visualização usam o cliente da sessão, por isso o RLS continua a valer.
  - As fotografias privadas aparecem com ligações assinadas e temporárias.
- **Metadados, JSON-LD e mapa do site:** construídos por funções puras em `src/lib/seo/`, com testes
  unitários.
- **Aviso por email:** corre depois da resposta ao visitante (`after()`). Envia pelo Resend, ou pelo Mailpit
  fora de produção.

**Tecnologia:** Next.js 16 (Cache Components, Draft Mode, `sitemap.ts`, `after`), Supabase, Vitest,
Playwright com Mailpit.

**Spec:** `docs/superpowers/specs/2026-12-22-fase-6-ligacao-painel-site-design.md`

## Restrições globais

- Português europeu.
- Nenhum conteúdo institucional nos componentes: nomes, datas e locais do JSON-LD e dos metadados vêm da base
  de dados ou de `SITE_NAME`.
- **Pré-visualização:**
  - exige `getAccess("editor")` com decisão `ok`, na rota de entrada **e** em cada página que mostra o
    rascunho;
  - sem sessão, a página mostra o conteúdo público.
- **Variáveis novas, só no servidor:**
  - `RESEND_API_KEY` e `NOTIFY_FROM`;
  - documentá-las em `.env.example`, sem valores.
- **Textos fixos:**
  - faixa: "Pré-visualização. Esta página mostra o rascunho e pode ainda não estar publicada.";
  - botão: "Sair da pré-visualização";
  - botão no painel: "Pré-visualizar";
  - assunto do email: "Nova mensagem no site: <assunto>".
- Antes de concluir: `npm run check`, `npm run build` e `npm run test:e2e`.

## Review Focus

1. **Um visitante com um cookie de Draft Mode válido mas sem sessão da equipa** (por exemplo, depois de
   sair do painel) vê só conteúdo público. Teste e2e na Task 3.
2. **Uma fotografia privada de um rascunho** não passa ao bucket público por ser pré-visualizada. Teste e2e
   na Task 3.
3. **O envio de email falha** (por exemplo, o Resend recusa): a mensagem fica gravada e o visitante vê
   sucesso. Teste unitário do transporte com `fetch` a falhar, na Task 2.
4. **Uma mensagem chega quando não há contas da Direção ativas:** não rebenta e não envia nada. Teste
   unitário na Task 2.
5. **Uma notícia sem capa:** a imagem de partilha é o emblema. Teste unitário na Task 1.

---

### Task 1: SEO

**Files:**
- Create:
  - `src/lib/seo/metadata.ts`;
  - `src/lib/seo/json-ld.ts`;
  - `src/app/sitemap.ts`;
  - `src/components/site/json-ld.tsx`.
- Modify:
  - `src/app/(site)/{noticias,agenda,galeria,atividades}/[slug]/page.tsx`;
  - `src/app/(site)/page.tsx`;
  - `src/lib/data/public.ts`, para acrescentar `listSitemapEntries()`.
- Test: `tests/unit/seo-metadata.test.ts`, `tests/e2e/seo.spec.ts`

**Interfaces:**
- Produces:
  - `pageMetadata(input: { title: string; description?: string | null; path: string; image?: Photo; type?: "article" | "website"; publishedAt?: string | null }): Metadata`:
    - preenche `title`, `description`, `alternates.canonical = path`;
    - `openGraph`: `title`, `description`, `url`, `type`, `locale: "pt_PT"`, `siteName: SITE_NAME`, e
      `images: [image ?? { url: "/icon.png" }]`;
    - `twitter.card`: `summary_large_image` com imagem, `summary` sem imagem.
  - `eventJsonLd(event: EventDetail, url: string)`, `newsJsonLd(news: NewsDetail, url: string)` e
    `organizationJsonLd(siteUrl: string)`: objetos `schema.org`. Só incluem as chaves cujo valor existe.
  - `<JsonLd data={object} />`: `<script type="application/ld+json">`. Escapa `<` como `\u003c` para não se
    poder fechar o script.
  - `listSitemapEntries(): Promise<{ path: string; lastModified?: string }[]>`: com `'use cache'`,
    `cacheLife("minutes")` e as tags `news`, `events`, `galleries`, `activities`. Inclui só conteúdo
    publicado e com `published_at <= agora`.

- [ ] **Step 1:** Escrever `tests/unit/seo-metadata.test.ts`.
  - **`pageMetadata`:**
    - com imagem, `openGraph.images[0].url` é a imagem e `twitter.card` é `"summary_large_image"`;
    - sem imagem, é `/icon.png` e `twitter.card` é `"summary"`;
    - `alternates.canonical` é o caminho;
    - uma descrição `null` fica fora.
  - **`newsJsonLd`:** `@type` é `NewsArticle`, com `headline` e `datePublished`, e sem `image` quando não há
    foto.
  - **`eventJsonLd`:** `@type` é `Event`, com `startDate`; `location.name` só quando há local.
  - **`JsonLd`:** com um título que contém `</script>`, o HTML gerado não contém `</script>` antes do fim.
    Usar `renderToStaticMarkup`.
- [ ] **Step 2:** Correr `npx vitest run tests/unit/seo-metadata.test.ts` → falha.
- [ ] **Step 3:** Escrever `tests/e2e/seo.spec.ts`, com dados criados pelo `adminClient` e apagados no fim:
  - `/sitemap.xml` tem `/noticias/<publicada>` e não tem `/noticias/<rascunho>`;
  - `/noticias/<publicada>` tem `link[rel=canonical]`, `meta[property="og:title"]`, `og:image` e um
    `script[type="application/ld+json"]` com `"NewsArticle"`;
  - `/noticias/nao-existe-<uuid>` mostra "não encontrada" e tem `meta[name=robots][content*=noindex]`.
- [ ] **Step 4:** Implementar os módulos e usá-los.
  - `generateMetadata` das quatro páginas de detalhe usa `pageMetadata`.
  - A página inicial ganha `organizationJsonLd`.
  - As páginas de notícia e de evento mostram o `<JsonLd>`.
  - `sitemap.ts` junta as páginas fixas e as entradas, com URLs absolutos a partir de
    `NEXT_PUBLIC_SITE_URL`.
- [ ] **Step 5:** Correr os testes unitários; depois `npm run build` e o e2e `seo.spec.ts` → passam. Correr
  `npm run check` → passa.
- [ ] **Step 6:** Commit — `feat(site): mapa do site, metadados de partilha e dados estruturados`

### Task 2: Aviso por email das mensagens

**Files:**
- Create:
  - `src/lib/notify/mail.ts` (`server-only`);
  - `src/lib/notify/new-message.ts` (`server-only`);
  - `src/lib/notify/text.ts` (puro).
- Modify:
  - `src/lib/contact/actions.ts` (`insert … select("id")` e `after(() => notifyNewMessage(...))`);
  - `.env.example`.
- Test: `tests/unit/notify.test.ts`, `tests/e2e/contactos.spec.ts`, ou um novo
  `tests/e2e/aviso-mensagem.spec.ts`.

**Interfaces:**
- Produces:
  - `newMessageEmail(input: { id: string; subject: MessageSubject; siteUrl: string }): { subject: string; text: string; html: string }`
    - usa `SUBJECT_LABEL` do formulário;
    - sem dados pessoais.
  - `type MailTransport = { kind: "resend"; apiKey: string } | { kind: "mailpit"; url: string } | { kind: "none" }`
  - `chooseTransport(env: { RESEND_API_KEY?: string; MAILPIT_URL?: string; NEXT_PUBLIC_SITE_ENV?: string }): MailTransport`
    - com a chave do Resend, usa o Resend;
    - sem a chave e fora de produção, com `MAILPIT_URL`, usa o Mailpit;
    - caso contrário, não envia (`none`).
  - `sendMail(transport, message: { from: string; to: string[]; subject: string; text: string; html: string }, fetchImpl = fetch): Promise<boolean>`
    - devolve `false` em caso de erro ou resposta não 2xx; nunca lança erros;
    - com `to` vazio, devolve `true` sem chamar `fetch`.
  - `notifyNewMessage(id: string, subject: MessageSubject): Promise<void>`
    - destinatários: `createAdminClient()` com perfis `is_active` e `role in (direcao, admin)`, cruzados com
      `auth.admin.listUsers` (só emails de quem não está bloqueado);
    - remetente: `NOTIFY_FROM`, ou por omissão `CCDM <nao-responder@ccdm.pt>` só fora de produção.

- [ ] **Step 1:** Escrever `tests/unit/notify.test.ts`.
  - O email não contém "Ana Silva" nem o texto, e contém o URL `/admin/mensagens/<id>` e "Ser sócio".
  - `chooseTransport`, nos três casos.
  - `sendMail`:
    - com `fetchImpl` a lançar um erro → `false`;
    - com uma resposta 500 → `false`;
    - com o Resend → `POST https://api.resend.com/emails` com `Authorization: Bearer`;
    - com `to: []` → `true` e `fetch` não é chamado.
- [ ] **Step 2:** Correr → falha.
- [ ] **Step 3:** Escrever o e2e.
  1. cria uma conta da Direção;
  2. envia o formulário de `/contactos` pelo mesmo caminho do `contactos.spec.ts` existente;
  3. `waitForEmail(direcao.email, "Nova mensagem no site")`: o texto contém `/admin/mensagens/` e não contém
     o nome nem a mensagem escritos.
- [ ] **Step 4:** Implementar e ligar com `after()`, de `next/server`.
- [ ] **Step 5:** Correr os testes unitários, o build e o e2e → passam. Correr `npm run check`.
- [ ] **Step 6:** Commit — `feat(site): aviso por email das mensagens novas`

### Task 3: Pré-visualização

**Files:**
- Create:
  - `src/lib/data/preview.ts` (`server-only`);
  - `src/lib/preview/paths.ts` (puro);
  - `src/app/api/pre-visualizar/route.ts`;
  - `src/lib/preview/actions.ts` (sair);
  - `src/components/site/preview-banner.tsx`;
  - `src/components/admin/preview-link.tsx`.
- Modify:
  - as páginas `noticias/[slug]`, `agenda/[slug]`, `galeria/[slug]`, `sobre` e `privacidade`;
  - os formulários do painel de notícia, evento, galeria e página.
- Test: `tests/unit/preview-paths.test.ts`, `tests/e2e/pre-visualizar.spec.ts`

**Interfaces:**
- Produces:
  - `type PreviewKind = "noticia" | "evento" | "galeria" | "pagina"`
  - `previewPath(kind: PreviewKind, row: { slug?: string | null; key?: string | null }): string | null`
    - notícia → `/noticias/<slug>`;
    - evento → `/agenda/<slug>`;
    - galeria → `/galeria/<slug>`;
    - página `historia`, `missao` ou `instalacoes` → `/sobre`;
    - página `privacidade` → `/privacidade`;
    - página `apresentacao` ou qualquer outro valor → `null`.
  - `isPreview(): Promise<boolean>`: `draftMode().isEnabled` e `getAccess("editor")` com decisão `ok`.
  - Leitores sem cache, com o cliente da sessão, devolvendo os mesmos tipos dos leitores públicos:
    `getNewsPreview(slug)`, `getEventPreview(slug)`, `getGalleryPreview(slug)` e `getPagePreview(key)`.
    - **Fotografias:** `publicMediaUrl` quando estão no bucket público; caso contrário,
      `createSignedUrl(path, 3600)` no `media-private`.
    - Para não duplicar código, separar em `public.ts` a conversão das linhas, que passa a receber uma função
      `photoUrl`. Os leitores públicos continuam a exigir o bucket público.
  - `exitPreview(fd: FormData): Promise<void>`: Server Action que faz `draftMode().disable()` e
    `redirect(path)`, aceitando só caminhos que começam por `/` e não por `//`.

- [ ] **Step 1:** Escrever `tests/unit/preview-paths.test.ts`, com os casos de `previewPath` acima, incluindo
  slug vazio → `null`.
- [ ] **Step 2:** Correr → falha.
- [ ] **Step 3:** Escrever `tests/e2e/pre-visualizar.spec.ts`.
  - **Notícia em rascunho com capa privada:**
    1. um editor abre `/api/pre-visualizar?tipo=noticia&id=<id>`, chega a `/noticias/<slug>` e vê o título,
       a faixa e a imagem a carregar (`naturalWidth > 0`);
    2. a imagem tem um URL com `token=`, e o endereço público da mesma fotografia responde com erro;
    3. "Sair da pré-visualização" mostra "não encontrada".
  - **Sem sessão:** um visitante com a mesma ligação vai para `/admin/entrar`; em `/noticias/<slug>` vê
    "não encontrada".
  - **Sessão terminada:** o cookie de Draft Mode de um editor que saiu do painel (cookies da sessão apagadas)
    mostra "não encontrada" e não mostra a faixa.
  - **No painel:** o editor da notícia tem a ligação "Pré-visualizar", que abre noutra aba.
  - **Página fixa:** pré-visualizar a página "instalacoes" em rascunho mostra o texto em `/sobre`.
- [ ] **Step 4:** Implementar.
  - **A rota:** `GET`, `getAccess("editor")`. Sem `ok`, redireciona para `/admin/entrar`. Depois lê a linha
    com `createClient()` do servidor, calcula `previewPath` (404 se `null`), faz `enable()` e
    `redirect(path)`.
  - **As páginas:** `if (await isPreview())`, usam o leitor de pré-visualização e mostram
    `<PreviewBanner path=… />`.
    - Se uma página deixar de compilar por ler pedidos fora de `<Suspense>`, mover a leitura para dentro de
      um componente com `<Suspense>` e registar a decisão no ledger.
  - **Os formulários do painel:** `<PreviewLink kind id />`, só quando há `id`. Na página "apresentacao",
    mostra a explicação de que só aparece na página inicial quando não há eventos nem notícias.
- [ ] **Step 5:** Correr os testes unitários, o build e o e2e → passam. Correr `npm run check`.
- [ ] **Step 6:** Commit — `feat: pré-visualização de rascunhos no site`

### Task 4: Agendadas, verificação e relatório

**Files:**
- Create: `tests/e2e/agendadas.spec.ts`, `docs/10-fase-6-ligacao-painel-site.md`

- [ ] **Step 1:** Escrever o e2e da notícia agendada.
  1. com o `adminClient`, criar uma notícia `published` com `published_at = agora + 60 s`;
  2. `/noticias` não a tem;
  3. `expect.poll(..., { timeout: 240_000, intervals: [10_000] })` até a ter, com `test.setTimeout(300_000)`;
  4. só no projeto desktop.
- [ ] **Step 2:** Correr → passa. É uma prova de um comportamento já existente: registar `Ruling` se passar
  à primeira.
- [ ] **Step 3:** Verificação completa:
  - `npm run format:check`;
  - `npm run check`;
  - `supabase db reset` e `supabase test db`;
  - `npm run test:integration`;
  - `npm run build`;
  - e2e duas vezes, com 0 falhas.
- [ ] **Step 4:** Relatório `docs/10-…`, com a estrutura dos anteriores. Configuração externa:
  - `RESEND_API_KEY` e `NOTIFY_FROM` no alojamento;
  - domínio verificado no Resend;
  - `NEXT_PUBLIC_SITE_URL` de produção, usado no mapa do site e nos canónicos.

  Commit: `docs: relatório da Fase 6`.
