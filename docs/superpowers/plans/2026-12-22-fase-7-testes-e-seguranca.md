# Fase 7 — Testes, acessibilidade, desempenho e segurança: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for
> tracking.

**Objetivo:** provar, com testes e medições, que o site e o painel são acessíveis, rápidos e seguros, e
fechar os pormenores adiados que afetam pessoas.

**Arquitetura:**
- **Acessibilidade e teclado:** novos e2e com axe dentro do Playwright.
- **Segurança:** e2e e testes de integração para cabeçalhos, ações sem sessão, uploads e XSS.
- **Duas gravações atómicas:** funções SQL `security invoker`.
- **Lighthouse:** script manual.
- **Gitleaks:** no CI.

**Tecnologia:** Playwright, `@axe-core/playwright`, Lighthouse (`npx`), gitleaks (Docker), pgTAP, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-22-fase-7-testes-e-seguranca-design.md`

## Restrições globais

- Português europeu.
- **Axe:**
  - meta: zero violações `serious` e `critical` com as etiquetas `wcag2a`, `wcag2aa`, `wcag21a` e
    `wcag21aa`;
  - uma regra só é excluída com um comentário que diga porquê.
- **Larguras:** 360, 768, 1280 e 1920 px no site; 360 e 1280 px no painel.
- **Lighthouse (telemóvel):** 90 ou mais em desempenho, acessibilidade, boas práticas e SEO.
- **Cada correção de segurança ou de comportamento** começa com um teste que falha.
- **Migrações novas:** funções `security invoker` no esquema `public`, com `grant execute` só a
  `authenticated`, e teste pgTAP.
- Antes de concluir: `npm run check`, `npm run build`, `npm run test:e2e`, `supabase test db` e
  `npm run test:integration`.

## Review Focus

1. **Uma violação de acessibilidade num estado que só existe depois de uma ação** (erro de formulário,
   diálogo aberto, menu aberto). Os testes da Task 1 correm o axe também com o menu aberto, com o
   formulário em erro e com o diálogo de confirmação aberto.
2. **Uma Server Action nova, de fases futuras, sem verificação de sessão.** O teste da Task 2 percorre
   todos os ficheiros `actions.ts` do painel e confirma que cada ação exportada chama
   `actionGuard`/`requireStaff`/`memberGuard`.
3. **A função SQL de "Retirar" chamada por quem não pode editar a galeria.** O teste pgTAP da Task 3
   confirma que o RLS a recusa.
4. **Cancelar o convite de uma conta que já entrou.** Teste e2e na Task 4: a conta mantém-se.
5. **Pré-visualizar um rascunho com título de pesquisa vazio.** O título do separador é o título do
   rascunho. Teste na Task 4.

---

### Task 1: Acessibilidade, teclado e larguras

**Files:**
- Create:
  - `tests/e2e/support/a11y.ts`;
  - `tests/e2e/acessibilidade.spec.ts`;
  - `tests/e2e/teclado.spec.ts`.
- Modify: `package.json` (devDependency `@axe-core/playwright`); componentes onde o axe encontrar
  violações.

**Interfaces:**
- Produces:
  - `expectNoA11yViolations(page: Page, context: string): Promise<void>`
    - usa `AxeBuilder` com as etiquetas das restrições globais;
    - falha com a lista das violações `serious` e `critical` (id, alvo, ajuda).
  - `WIDTHS = [360, 768, 1280, 1920]`.

- [ ] **Step 1:** Instalar `@axe-core/playwright` como devDependency, fixando a versão.
- [ ] **Step 2:** Escrever `acessibilidade.spec.ts`.
  - **Site público:**
    - páginas: `/`, `/atividades`, uma atividade do seed, `/agenda`, um evento do seed, `/noticias`, uma
      notícia do seed, `/galeria`, uma galeria do seed, `/sobre`, `/contactos`, `/privacidade` e um
      endereço inexistente;
    - em cada largura, o axe passa e `hasNoHorizontalScroll` é verdadeiro.
  - **Estados:**
    - menu do telemóvel aberto (360 px);
    - formulário de contacto enviado vazio (com erros visíveis).
  - **Painel (editor e administrador, 360 e 1280 px):**
    - `/admin/entrar`;
    - `/admin`, `/admin/noticias`, `/admin/noticias/nova`, `/admin/fotografias`, `/admin/galerias`,
      `/admin/mensagens`, `/admin/historico` e `/admin/conta`;
    - para o administrador: `/admin/equipa`;
    - um formulário de notícia com erro;
    - um diálogo de eliminar aberto.
- [ ] **Step 3:** Correr com o build atual e registar as violações encontradas (RED esperado, ou verde se não
  houver nenhuma; registar `Ruling` nesse caso).
- [ ] **Step 4:** Corrigir cada violação na origem (contraste, nomes acessíveis, `label`, hierarquia).
  Corrigir também a deslocação horizontal de "(Administrador)" e do botão da palavra-passe a 360 px, na
  Equipa e em «A minha conta» (item g).
- [ ] **Step 5:** Escrever `teclado.spec.ts`.
  - **Saltar para o conteúdo:** o primeiro Tab foca "Saltar para o conteúdo"; Enter leva o foco para
    `#conteudo`.
  - **Menu (360 px):** Enter abre, Esc fecha, e o foco volta ao botão "Menu".
  - **Contacto:** preencher e enviar o formulário só com Tab, escrita e Espaço, até "Mensagem enviada".
  - **Painel:** no diálogo de eliminar, o foco fica dentro dele; Esc fecha-o e o foco volta ao botão
    "Eliminar".
  - **Foco visível:** em 5 elementos interativos do site, ao receberem foco pelo teclado, o
    `outline-style` não é `none` ou existe `box-shadow`.
- [ ] **Step 6:** Correr → corrigir o que falhar → passa.
- [ ] **Step 7:** Correr `npm run check` → passa. Commit:
  `test(a11y): axe, teclado e larguras no site e no painel`.

### Task 2: Segurança — revisão e testes

**Files:**
- Create:
  - `tests/e2e/seguranca.spec.ts`;
  - `tests/unit/server-actions-guard.test.ts`;
  - `.gitleaks.toml` (só se for preciso excluir falsos positivos, com justificação).
- Modify: `.github/workflows/ci.yml`, para acrescentar o passo "Segredos (gitleaks)"; mais o código onde a
  revisão encontrar falhas.
- Test: os ficheiros acima e testes de integração onde fizer sentido.

- [ ] **Step 1:** Escrever `seguranca.spec.ts`.
  - **Cabeçalhos em `/`, `/admin/entrar` e `/sitemap.xml`:**
    - CSP com `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`, e `script-src` sem
      origens além de `'self'`, `'unsafe-inline'` e o Turnstile;
    - `X-Content-Type-Options: nosniff`, `Referrer-Policy` e `Permissions-Policy` presentes;
    - em `/admin/*`, também `X-Robots-Tag: noindex`.
  - **Sem sessão:** `POST` a uma Server Action do painel, com o cabeçalho `Next-Action` copiado de um
    formulário real, não grava nada. Usar a ação de criar notícia: a tabela fica igual.
  - **Editor numa ação de administrador:** o editor chama a ação de convidar e não é criada nenhuma
    conta.
  - **Uploads:**
    - um ficheiro de texto chamado `x.jpg` é recusado com a mensagem de formato;
    - um SVG com `<script>` é recusado.
  - **XSS:** uma notícia publicada com um corpo de texto rico que contém um nó de texto
    `<script>alert(1)</script>` e uma ligação `javascript:alert(1)`:
    - o HTML público não contém `<script>alert`;
    - nenhuma `a[href^="javascript:"]`.
  - **Rotas de API:** `GET /api/pre-visualizar` sem sessão redireciona; nenhuma outra rota em
    `src/app/api` (listar).
  - **Mapas de código:** `/_next/static/**/*.map` não é servido (404).
- [ ] **Step 2:** Escrever `server-actions-guard.test.ts`.
  - lê todos os ficheiros `src/lib/**/actions.ts` com `"use server"`;
  - para cada `export async function`, o corpo chama `actionGuard(`, `requireStaff(`, `memberGuard(`,
    `getAccess(` ou `draftMode(`;
  - `exitPreview` e o formulário público entram numa lista explícita de exceções, com a razão.
- [ ] **Step 3:** Correr os testes → registar o que falhar. É uma falha real: corrigir na origem.
- [ ] **Step 4:** Fazer a revisão manual com a lista abaixo e anotar no ledger cada ponto como verificado,
  ou como falha com teste e correção:
  - RLS em todas as tabelas expostas (`select relname from pg_class … where relrowsecurity = false` no
    esquema `public`);
  - funções `security definer` fora do esquema `private`;
  - uso de `createAdminClient` só nos sítios permitidos;
  - `dangerouslySetInnerHTML` (só no JSON-LD escapado);
  - redirecionamentos a partir de parâmetros;
  - `NEXT_PUBLIC_*` sem segredos;
  - mensagens de erro sem detalhes internos;
  - limites de tamanho nos formulários;
  - cookies de sessão `httpOnly`, `secure` em produção e `sameSite`;
  - limite de tentativas na entrada (Supabase);
  - `npm audit`.
- [ ] **Step 5:** Correr o gitleaks localmente sobre todo o histórico:
  `docker run --rm -v "$PWD:/repo" ghcr.io/gitleaks/gitleaks:v8.24.3 git /repo --redact`.
  - O resultado esperado é 0 fugas.
  - Se houver falsos positivos (por exemplo, as chaves públicas de demonstração do Supabase local nos
    testes), criar `.gitleaks.toml` com a exclusão e a razão.
  - Acrescentar o mesmo passo ao CI, antes do `npm ci`, com `fetch-depth: 0` no checkout.
- [ ] **Step 6:** Correr `npm run check`, o build e os e2e novos → passam. Commit:
  `test(seguranca): cabeçalhos, ações sem sessão, uploads, XSS e segredos no CI`.

### Task 3: Gravações atómicas nas galerias

**Files:**
- Create:
  - migração `supabase/migrations/<timestamp>_galerias_operacoes_atomicas.sql`;
  - `supabase/tests/galerias_atomicas.test.sql`.
- Modify:
  - `src/lib/admin/galleries/actions.ts` (`removeGalleryItem`, `saveGalleryItem`);
  - `src/lib/supabase/database.types.ts` (`npm run db:types`);
  - o texto da confirmação de eliminar uma galeria vazia (item a).

**Interfaces:**
- Produces:
  - `public.remove_gallery_item(p_gallery_id uuid, p_media_id uuid) returns void`
    - `security invoker`;
    - limpa `galleries.cover_media_id` se for essa fotografia, e apaga a linha de `gallery_items`;
    - se não houver linha, lança `P0002`.
  - `public.save_gallery_item(p_gallery_id uuid, p_media_id uuid, p_caption text, p_alt_text text) returns void`
    - `security invoker`;
    - atualiza `gallery_items.caption` e `media.alt_text` (com a mesma validação de tamanho que a tabela).

- [ ] **Step 1:** Escrever o teste pgTAP.
  - Como editor autor:
    - `remove_gallery_item` tira a capa e a linha;
    - `save_gallery_item` grava os dois campos.
  - Como `anon`: as duas funções dão erro de permissão.
  - Um `alt_text` vazio faz falhar a operação, e a legenda **não** fica gravada (atomicidade).
- [ ] **Step 2:** Correr `supabase test db` → falha (as funções não existem).
- [ ] **Step 3:** Escrever a migração, aplicá-la (`supabase db reset`) e gerar os tipos.
- [ ] **Step 4:** Mudar as duas ações para `rpc`, mantendo as mensagens atuais. Na confirmação, uma galeria
  com 0 fotografias diz "Esta galeria não tem fotografias.". Antes, acrescentar ao e2e das galerias um
  teste deste texto, que tem de falhar primeiro.
- [ ] **Step 5:** Correr pgTAP, os e2e das galerias e `npm run check` → passam. Commit:
  `fix(galerias): retirar e editar fotografias numa só operação`.

### Task 4: Equipa, histórico e pré-visualização

**Files:**
- Modify:
  - `src/lib/admin/history/labels.ts`;
  - `src/lib/admin/team/actions.ts`;
  - `src/lib/admin/team/auth-admin.ts`;
  - `src/lib/admin/team/rules.ts`;
  - `src/app/(site)/{noticias,agenda,galeria}/[slug]/page.tsx` (`generateMetadata` em pré-visualização).
- Test:
  - `tests/unit/history-labels.test.ts`;
  - `tests/unit/team-rules.test.ts`;
  - `tests/e2e/admin-equipa.spec.ts`;
  - `tests/e2e/pre-visualizar.spec.ts`.

- [ ] **Step 1:** Escrever os testes.
  - **(d) `describeEntry`** de um `role_change` cujas alterações só têm `is_active`:
    - false → "desativou a conta de «Nome»";
    - true → "reativou a conta de «Nome»".

    Se tiver `role`, continua "mudou a função de".
  - **(e) e2e:** "Cancelar convite" de uma conta que já entrou (criada com `last_sign_in_at`, mas com
    `invited_at` vazio) é recusado; a conta mantém-se.
  - **(f) `TEAM_MESSAGES.deactivatedNotBanned`:** "A conta foi desativada, mas não foi possível bloquear
    já o acesso. Tente desativar outra vez." Teste unitário do texto e da escolha da mensagem.
  - **(h) e2e:** na pré-visualização, `page.title()` contém o título do rascunho.
- [ ] **Step 2:** Correr → falham.
- [ ] **Step 3:** Implementar.
  - **(d):** `describeParts` olha para os campos alterados no `role_change`.
  - **(e):** `deleteInvitedUser` também exige `invited_at`.
  - **(f):** quando `setBanned` falha depois de `is_active=false`, `deactivateMember` devolve a mensagem
    nova.
  - **(h):** `generateMetadata` usa `isPreview()` e o leitor de pré-visualização.
- [ ] **Step 4:** Correr os testes unitários, o build e os e2e afetados → passam. Commit:
  `fix(painel): histórico de desativações, convites e título da pré-visualização`.

### Task 5: Desempenho, verificação final e relatório

**Files:**
- Create:
  - `scripts/lighthouse.mjs`;
  - `docs/11-fase-7-testes-e-seguranca.md`.
- Modify: `package.json` (script `lighthouse`); o código, se as medições o exigirem.

- [ ] **Step 1:** Escrever `scripts/lighthouse.mjs`.
  - Corre `npx lighthouse@13` em cada URL da spec contra `http://localhost:3100`, com
    `--chrome-path` = Chromium do Playwright, `--form-factor=mobile` e `--output=json`.
  - Imprime uma tabela das 4 categorias.
  - Sai com código 1 se alguma ficar abaixo de 90.
- [ ] **Step 2:** Correr contra o build local. Corrigir o que ficar abaixo de 90. O que depender do ambiente
  local fica explicado no relatório, com `Ruling`.
- [ ] **Step 3:** Verificação completa:
  - `npm run format:check`;
  - `npm run check`;
  - `supabase db reset` e `supabase test db`;
  - `npm run test:integration`;
  - `npm run build`;
  - e2e duas vezes, com 0 falhas;
  - `npm audit`;
  - gitleaks.
- [ ] **Step 4:** Relatório `docs/11-…`, com a estrutura dos anteriores. Inclui:
  - a lista de verificação de segurança com o estado de cada ponto;
  - os riscos aceites: CSP com `'unsafe-inline'` e as razões;
  - a tabela do Lighthouse;
  - a lista "antes de publicar" para a Fase 8.

  Commit: `docs: relatório da Fase 7`.
