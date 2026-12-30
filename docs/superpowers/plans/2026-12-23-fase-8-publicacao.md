# Fase 8 — Publicação: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** preparar o código e o Supabase de produção, e o guia, para a etapa A (site novo num endereço
`vercel.app`, não indexado). Depois, a etapa B (domínio), só com autorização.

**Architecture:**
- **Código:** a rota protegida `/api/manter-ativo` com um *cron* da Vercel, e `X-Robots-Tag: noindex` em
  todas as rotas fora de produção.
- **Supabase:** projeto criado pela ligação MCP da sessão, com as migrações aplicadas pelos nomes dos
  ficheiros.
- **Guia:** `docs/12` para os passos que só a utilizadora pode fazer, mais testes de fumo só de leitura
  para o endereço real.

**Tech Stack:** Next.js 16 (Route Handler), Vercel Cron (`vercel.json`), Supabase MCP, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-23-fase-8-publicacao-design.md`

## Global Constraints

- **Português europeu.** Nenhum conteúdo institucional inventado; o seed nunca vai para produção.
- **Segredos:** nenhum segredo no repositório, nos registos ou no chat. Os valores secretos são copiados
  pela utilizadora entre painéis.
- **Operações na produção** (criar o projeto, migrações, SQL que escreve) só dentro desta execução
  aprovada, e cada uma é registada no ledger. O DNS, o merge para `master`, o GitHub Pages e a visibilidade
  do repositório **não** fazem parte desta execução: são a etapa B, com nova autorização.
- **Supabase de produção:** projeto `ccdm`, plano gratuito, região `eu-central-1`, custo confirmado a 0 €
  antes de criar.
- **Antes de concluir:** `npm run format:check`, `npm run check`, `npm run build`, `npm run test:e2e`,
  `supabase test db` e `npm run test:integration`.

## Review Focus

1. **`/api/manter-ativo` com `CRON_SECRET` vazio ou em falta no servidor.** Tem de responder 401 a tudo,
   e nunca aceitar `Bearer ` vazio. Teste unitário.
2. **O `noindex` a escapar para produção.** Em `production` não há `X-Robots-Tag` nas páginas públicas.
   Teste unitário da função que monta os cabeçalhos.
3. **O histórico de migrações remoto diferente dos ficheiros.** `list_migrations` tem de mostrar
   exatamente as 7 versões dos nomes dos ficheiros.
4. **Os testes de fumo a escrever dados na produção.** O ficheiro de fumo só faz pedidos GET e corre sem
   contas de teste.
5. **O `pg_cron` em falta antes da migração de eliminação automática.** É ativado e verificado antes de
   aplicar as migrações.

---

### Task 1: Manter o Supabase ativo e `noindex` fora de produção

**Files:**
- Create:
  - `src/app/api/manter-ativo/route.ts`;
  - `src/lib/keepalive.ts`;
  - `vercel.json`;
  - `tests/unit/keepalive.test.ts`.
- Modify:
  - `next.config.ts` e `src/lib/security/headers.ts` (`noindex` fora de produção);
  - `.env.example` (`CRON_SECRET`);
  - `playwright.config.ts` (`CRON_SECRET` de teste no `webServer.env`);
  - `tests/e2e/seguranca.spec.ts` (a lista de rotas de API passa a ter duas);
  - os testes dos cabeçalhos.

**Interfaces:**
- Produces:
  - `isCronAuthorized(header: string | null, secret: string | undefined): boolean`, em
    `src/lib/keepalive.ts`:
    - comparação em tempo constante (`timingSafeEqual` sobre buffers do mesmo tamanho);
    - `false` se o segredo tiver menos de 32 caracteres ou estiver vazio;
  - `GET /api/manter-ativo`:
    - 401 `{ ok: false }` sem autorização;
    - 200 `{ ok: true }` depois de uma leitura `select id … limit 1` com o cliente público, numa tabela
      pública sempre legível (a escolher; por exemplo `contact_information`);
    - 503 `{ ok: false }` se a leitura falhar;
    - `dynamic` (sem cache);
  - `robotsHeaders(siteEnv: string | undefined)`: `[{ source: "/:path*", headers: [{ key: "X-Robots-Tag",
    value: "noindex, nofollow" }] }]` fora de `production`, e `[]` em `production`.

Steps:
- [ ] **Step 1:** Testes unitários (RED):
  - `isCronAuthorized`: certo → true; errado, vazio, `null`, `"Bearer "`, sem `Bearer`, segredo curto e
    segredo indefinido → false;
  - `robotsHeaders("production")` → `[]`;
  - `robotsHeaders("preview")` e `robotsHeaders(undefined)` → com `noindex`.
- [ ] **Step 2:** Correr `npx vitest run tests/unit/keepalive.test.ts`. Expected: falha (módulo
  inexistente).
- [ ] **Step 3:** Implementar `src/lib/keepalive.ts`, a rota e `vercel.json` (`crons`:
  `[{ "path": "/api/manter-ativo", "schedule": "17 4 * * *" }]`), e usar `robotsHeaders` no `next.config.ts`.
  Acrescentar `CRON_SECRET` ao `.env.example`, com a explicação de que a Vercel o envia sozinha como
  `Authorization: Bearer`.
- [ ] **Step 4:** Testes e2e (RED antes do build novo):
  - **em `seguranca.spec.ts`:**
    - `/api/manter-ativo` sem cabeçalho → 401;
    - com o segredo de teste → 200 `{ ok: true }`;
    - `/api/qualquer-coisa` → 404;
  - **num teste de cabeçalhos:** no build local (`development`), `/` tem `X-Robots-Tag` com `noindex`.
- [ ] **Step 5:** `npm run build` e os e2e afetados → passam. `npm run check` → passa. Commit:
  `feat(publicacao): manter o Supabase ativo e noindex fora de produção`.

### Task 2: Supabase de produção

**Files:**
- Ledger only (nada no repositório, a não ser o registo no guia da Task 3).

**Interfaces:**
- Produces:
  - `SUPABASE_URL` público do projeto e a chave **publicável**, para o guia (não são segredos);
  - o identificador do projeto.

Steps:
- [ ] **Step 1:** `get_cost` (projeto, organização `afegxzuoeehnzwjxnmcl`). Expected: 0 €. Se não for 0 €,
  parar e perguntar.
- [ ] **Step 2:** `confirm_cost` e `create_project` (`ccdm`, `eu-central-1`). Esperar que fique
  `ACTIVE_HEALTHY` (`get_project`).
- [ ] **Step 3:** `list_extensions`; ativar `pg_cron` (`apply_migration` não: `execute_sql`
  `create extension if not exists pg_cron with schema pg_catalog;`, porque a própria migração repete a
  instrução sem efeito). Expected: `pg_cron` instalado.
- [ ] **Step 4:** Aplicar as 7 migrações por ordem, com `apply_migration`. O `name` é a parte do nome do
  ficheiro depois do timestamp e o conteúdo é o do ficheiro, sem alterações. Depois de cada uma, ver se
  há erro. Se houver: parar e registar.
- [ ] **Step 5:** Corrigir o histórico: `list_migrations`, depois `execute_sql` a atualizar
  `supabase_migrations.schema_migrations.version` de cada linha para o timestamp do ficheiro com o mesmo
  nome, e `list_migrations` outra vez. Expected: as 7 versões dos ficheiros, e nenhuma outra.
- [ ] **Step 6:** Verificação de leitura com `execute_sql`:
  - todas as tabelas de `public` com RLS (20);
  - funções `security definer` só em `private`;
  - `storage.buckets` com os 2 buckets e limites;
  - `cron.job` com `ccdm-eliminar-mensagens-antigas`;
  - `select count(*)` de `news`, `events`, `galleries`, `profiles` = 0 (sem seed).
- [ ] **Step 7:** `get_advisors` (security e performance). Expected: sem avisos `ERROR`. Os `WARN` ficam
  registados no guia, com a decisão sobre cada um.
- [ ] **Step 8:** `generate_typescript_types` e comparar com `src/lib/supabase/database.types.ts`.
  Expected: iguais (fora a ordem). Se diferirem: parar e investigar.
- [ ] **Step 9:** `get_project_url` e `get_publishable_keys`. Registar no ledger o URL e a chave
  publicável.

### Task 3: Guia da publicação e testes de fumo

**Files:**
- Create:
  - `docs/12-fase-8-publicacao.md`;
  - `tests/e2e/fumo.spec.ts`.
- Modify:
  - `package.json` (script `test:fumo`);
  - `playwright.config.ts` (o projeto `fumo` só com `fumo.spec.ts`; os outros projetos ignoram-no).

**Interfaces:**
- Consumes: o URL e a chave publicável da Task 2.
- Produces: `npm run test:fumo` com `E2E_BASE_URL=https://…`.

Steps:
- [ ] **Step 1:** `tests/e2e/fumo.spec.ts`, só GET, sem contas nem acesso à base de dados:
  - as páginas públicas principais respondem 200, com `h1`;
  - os cabeçalhos de segurança (os mesmos de `seguranca.spec.ts`);
  - `/admin` leva a `/admin/entrar`;
  - `/api/manter-ativo` sem segredo → 401;
  - `/sitemap.xml` → 200;
  - **conforme `FUMO_ESPERA_INDEXACAO`:**
    - sem a variável (etapa A): `robots.txt` com `Disallow: /` e `X-Robots-Tag` com `noindex`;
    - `=1` (etapa B): `robots.txt` permite e não há `noindex` nas páginas públicas.
- [ ] **Step 2:** Correr contra o build local (`E2E_BASE_URL=http://localhost:3100 npm run test:fumo`).
  Expected: passa no modo da etapa A. Confirmar que falha com `FUMO_ESPERA_INDEXACAO=1` (prova que o
  teste distingue os dois modos).
- [ ] **Step 3:** Escrever `docs/12-fase-8-publicacao.md`, na estrutura dos relatórios anteriores, com:
  - o que foi feito;
  - **etapa A, em lista para marcar, com quem faz cada passo:**
    - definições do painel Supabase, com os caminhos dos menus;
    - Resend;
    - Turnstile;
    - Vercel (ramo de produção, variáveis, `CRON_SECRET` gerado com `openssl rand -base64 48`);
    - primeiro administrador;
    - `test:fumo` e `lighthouse`;
  - **etapa B, em lista para marcar:** TTL, domínios na Vercel, só os A e o CNAME (MX, SPF e DKIM
    intocados), HTTPS, variáveis de produção, Supabase redirect, fumo com `FUMO_ESPERA_INDEXACAO=1`,
    `legacy-v1`, merge, ramo de produção, Pages e repositório privado;
  - **como voltar atrás;**
  - **cópias de segurança mensais** (`supabase db dump`, guardadas fora do repositório);
  - **os avisos do `get_advisors`.**

  Nenhum valor secreto. O URL e a chave publicável podem aparecer.
- [ ] **Step 4:** Verificação completa (Global Constraints). Commit: `docs: guia da publicação (Fase 8)`.
  Push.

### Depois desta execução (não faz parte dela)

- **A utilizadora faz** os passos «tu» da etapa A e diz quando estiverem feitos.
- **Eu faço então:**
  - o SQL do primeiro administrador, com autorização para esse `id`;
  - o `test:fumo` e o `lighthouse` contra o endereço `vercel.app` (ou deixo os comandos, se a rede não o
    permitir).
- **A etapa B** só começa com uma nova autorização explícita.
