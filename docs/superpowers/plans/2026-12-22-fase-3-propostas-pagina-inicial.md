# Fase 3 — Duas propostas da página inicial: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sistema de design partilhado e duas propostas completas da página inicial ("Cartaz" e "Jornal da terra") em `/propostas/a` e `/propostas/b`, com capturas para a direção escolher.

**Architecture:** As propostas são páginas Next.js reais. Recebem um único objeto `HomeContent` por props, por isso a Fase 6 só troca a origem dos dados (exemplo → base de dados). Os componentes partilhados (cabeçalho, rodapé, estado da atividade, bloco de data) e as regras de formatação vivem fora das propostas e são reutilizados pela versão escolhida. A rota `/propostas` tem `noindex`, um aviso "Exemplo" e não tem ligações a partir do site.

**Tech Stack:** Next.js 16.5 (App Router, Cache Components), React 19, Tailwind 4 (`@theme`), `next/font/google` (descarregada no build, servida pelo próprio site), sharp (preparação das fotografias), Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-fase-3-propostas-pagina-inicial-design.md`

## Global Constraints

- Interface em português europeu (pt-PT). Datas no fuso `Europe/Lisbon`.
- Nenhum conteúdo institucional real escrito nos componentes. Os exemplos vivem só em `src/app/propostas/dados-exemplo.ts` e são marcados como exemplo.
- Uma atividade com `operatingStatus` diferente de `"ativa"` nunca mostra "Em funcionamento".
- Cores do emblema: vermelho `#d82024`, preto `#202020`. Equipamento oficial vermelho e preto.
- Contraste do texto ≥ 4,5:1 (WCAG AA). Foco visível. `prefers-reduced-motion` respeitado.
- Sem pedidos a servidores externos no browser (fontes e imagens servidas pelo site).
- Fotografias com pessoas: nunca no git. Origem em `fotografias-locais/`, saída em `public/propostas/fotos/` (ignorada pelo git), sem EXIF.
- Nada de cartões com sombra, cantos muito redondos, botões em cápsula ou gradientes.

## Review Focus

1. Título muito longo (≈ 120 caracteres) num ecrã de 360 px: tem de quebrar sem transbordar na horizontal.
2. Listas vazias (sem eventos ou sem notícias): a secção mostra uma frase neutra ("Sem eventos agendados."), não um espaço vazio nem um erro.
3. Destaque sem fotografia: a composição continua legível (bloco tipográfico).
4. Fotografias em falta no build (CI, sem `fotografias-locais/`): a página carrega na mesma; os testes não dependem das imagens.
5. Menu móvel só com teclado: abre com Enter, fecha com Escape e devolve o foco ao botão.

---

### Task 1: Regras de formatação e estado das atividades

**Files:**
- Create: `src/lib/format/dates.ts`
- Create: `src/lib/activities/status.ts`
- Test: `tests/unit/dates.test.ts`, `tests/unit/activity-status.test.ts`

**Interfaces:**
- Produces:
  - `formatEventDate(iso: string): { weekday: string; day: string; month: string; monthShort: string; year: string; time: string | null; dateTime: string }`. Fuso Europe/Lisbon. `time` é `null` quando a hora local é 00:00 (evento só com dia). `dateTime` é a ISO original, para o `<time dateTime>`.
  - `formatNewsDate(iso: string): string` → por exemplo "14 de dezembro de 2026".
  - `type OperatingStatus = "ativa" | "planeada" | "suspensa" | "inativa"` (igual ao enum da base de dados).
  - `OPERATING_STATUS_LABEL: Record<OperatingStatus, string>` = `{ ativa: "Em funcionamento", planeada: "Planeada", suspensa: "Suspensa", inativa: "Inativa" }`.

- [ ] **Step 1: Write the failing tests**

```ts
// dates.test.ts
expect(formatEventDate("2026-07-04T15:30:00Z")).toMatchObject({ day: "4", month: "julho", monthShort: "jul", weekday: "sábado", time: "16:30" }); // verão: UTC+1
expect(formatEventDate("2026-01-10T15:30:00Z").time).toBe("15:30");                                                                        // inverno: UTC+0
expect(formatEventDate("2026-03-01T00:00:00Z").time).toBeNull();
expect(formatNewsDate("2026-12-14T10:00:00Z")).toBe("14 de dezembro de 2026");
// activity-status.test.ts
expect(OPERATING_STATUS_LABEL.planeada).toBe("Planeada");
for (const s of ["planeada", "suspensa", "inativa"] as const) expect(OPERATING_STATUS_LABEL[s]).not.toMatch(/funcionamento/i);
```

- [ ] **Step 2:** `npx vitest run tests/unit/dates.test.ts tests/unit/activity-status.test.ts`. Expected: FAIL (módulos inexistentes).
- [ ] **Step 3:** Implement with `Intl.DateTimeFormat("pt-PT", { timeZone: "Europe/Lisbon", … })`. Remove the trailing "." that pt-PT adds to `monthShort`.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Commit `feat: formatação de datas e estados das atividades`.

### Task 2: Tokens, fontes e verificação de contraste

**Files:**
- Modify: `src/app/globals.css` (tokens definitivos em `@theme`)
- Create: `src/app/fontes.ts`
- Modify: `src/app/layout.tsx` (variáveis das fontes no `<html>`)
- Test: `tests/unit/contrast.test.ts`

**Interfaces:**
- Produces:
  - CSS tokens (Tailwind classes `bg-*`, `text-*`, `border-*`):
    - `--color-ink: #202020`, `--color-paper: #f6f1e9` (claro quente), `--color-muted: #5a554e`, `--color-accent: #d82024`, `--color-accent-ink: #b3161a` (vermelho para texto sobre claro), `--color-night: #121212` (fundo da proposta A), `--color-on-night: #f6f1e9`, `--color-on-night-muted: #b9b2a8`, `--color-rule: #d8d0c4`;
    - fontes `--font-display-condensed` (Anton), `--font-serif` (Fraunces), `--font-sans` (Public Sans).
  - `src/app/fontes.ts` exports `anton`, `fraunces`, `publicSans` (`next/font/google`, `display: "swap"`, `variable` matching the tokens).
- [ ] **Step 1: Write the failing test.** `contrast.test.ts` reads `src/app/globals.css`, extracts `--color-*` hex values, computes the WCAG ratio and asserts ≥ 4.5 for each text pair: ink/paper, muted/paper, accent-ink/paper, on-night/night, on-night-muted/night, white/accent (botão vermelho com texto branco). Also asserts accent/night ≥ 3 (texto grande e elementos gráficos).
- [ ] **Step 2:** Run `npx vitest run tests/unit/contrast.test.ts`. Expected: FAIL (tokens em falta).
- [ ] **Step 3:** Update the tokens and fonts. Read `node_modules/next/dist/docs` on `next/font` first. Adjust the values if a pair fails. Do not lower the threshold.
- [ ] **Step 4:** Run the test. Expected: PASS. Run `npm run build`. Expected: success (fontes descarregadas no build).
- [ ] **Step 5:** Commit `feat: tokens de cor e tipografia do CCDM`.

### Task 3: Fotografias das propostas e rota de pré-visualização

**Files:**
- Create: `scripts/preparar-fotos-propostas.mjs`
- Modify: `.gitignore` (`/public/propostas/fotos/`), `package.json` (script `propostas:fotos`)
- Create: `src/app/propostas/layout.tsx`, `src/app/propostas/page.tsx` (índice com ligações às duas)
- Modify: `src/lib/seo/robots.ts` (`/propostas` em `disallow` em produção), `next.config.ts` (`X-Robots-Tag: noindex` em `/propostas` e `/propostas/:path*`)
- Test: `tests/unit/robots.test.ts` (acrescentar), `tests/e2e/propostas.spec.ts`

**Interfaces:**
- Produces:
  - fotos `public/propostas/fotos/{tenis-de-mesa,futebol-22,futebol-lance}.webp`, com larguras 1600 e 800 (`-800` no nome);
  - `PropostasLayout`: aviso fixo com `role="note"` e o texto "Exemplo — proposta visual com conteúdos fictícios. Não é o site publicado.", e `metadata.robots = { index: false, follow: false }`.
- [ ] **Step 1: Write the failing tests.**
  - Unit: `buildRobots("production", url).rules.disallow` contains `"/propostas"`.
  - e2e: `/propostas` responds with 200 and `x-robots-tag` containing `noindex`; it has `meta[name=robots][content*=noindex]`, the "Exemplo" note and links to `/propostas/a` and `/propostas/b`.
- [ ] **Step 2:** Run both. Expected: FAIL.
- [ ] **Step 3:** Implement. The script uses sharp: `.rotate()` (corrige a orientação), `.resize({ width })`, `.webp({ quality: 78 })`; sharp drops metadata by default. It prints a notice and exits with 0 if `fotografias-locais/` is missing. Source mapping: `1.jpg`→`tenis-de-mesa`, `2.jpg`→`futebol-22`, `3.jpg`→`futebol-lance`.
- [ ] **Step 4:** Run `npm run propostas:fotos`, then the tests. Expected: PASS. Check that `exiftool`/sharp metadata on the output has no EXIF.
- [ ] **Step 5:** Commit `feat: rota de propostas sem indexação e preparação de fotografias`.

### Task 4: Modelo `HomeContent`, dados de exemplo e componentes partilhados

**Files:**
- Create: `src/components/home/types.ts`
- Create: `src/app/propostas/dados-exemplo.ts`
- Create: `src/components/site/site-header.tsx`, `src/components/site/mobile-menu.tsx` (client), `src/components/site/site-footer.tsx`, `src/components/site/activity-status.tsx`, `src/components/site/event-date.tsx`
- Test: `tests/e2e/propostas.spec.ts` (menu móvel)

**Interfaces:**
- Produces (`types.ts`):

```ts
export type Photo = { src: string; srcSmall?: string; alt: string; width: number; height: number };
export type HomeActivity = { slug: string; name: string; category: "desporto" | "cultura" | "outro"; operatingStatus: OperatingStatus; summary: string; photo?: Photo };
export type HomeEvent = { slug: string; title: string; startsAt: string; place: string | null; activityName: string | null };
export type HomeNews = { slug: string; title: string; excerpt: string | null; publishedAt: string; photo?: Photo };
export type HomeContent = {
  featured: { kind: "event"; item: HomeEvent; photo?: Photo } | { kind: "news"; item: HomeNews } | { kind: "intro"; title: string; text: string; photo?: Photo };
  activities: HomeActivity[]; events: HomeEvent[]; news: HomeNews[];
  membership: { title: string; text: string; href: string };
  contacts: { label: string; value: string; href?: string }[];
};
export const NAV_ITEMS: { href: string; label: string }[]; // Início, Atividades, Agenda, Notícias, Galeria, Sobre, Contactos
```

  - `SiteHeader({ tone }: { tone: "night" | "paper" })`: o emblema (`/marca/ccdm-simbolo.webp`) com o nome completo como texto alternativo, a navegação e o `MobileMenu` abaixo de `md`.
  - `MobileMenu`: botão "Menu" com `aria-expanded` e `aria-controls`; fecha com Escape e devolve o foco ao botão.
  - `ActivityStatus({ status, tone })`: rótulo de `OPERATING_STATUS_LABEL`, com distinção visual (não só cor) entre ativa e planeada.
  - `EventDate({ iso, variant: "poster" | "inline" })`: usa `formatEventDate` dentro de `<time dateTime>`.
  - `SiteFooter({ tone, contacts })`.
  - `dados-exemplo.ts` exports `exampleHome: HomeContent`. Datas genéricas, sem nomes reais de pessoas nem resultados, títulos com "(exemplo)". Inclui:
    - pelo menos uma atividade `planeada`;
    - um título de cerca de 120 caracteres;
    - as três fotografias, usadas nas atividades e no destaque correspondentes (ténis de mesa e futebol).
- [ ] **Step 1: Write the failing e2e test** (projeto `telemovel`): on `/propostas/a`, focus the "Menu" button and press Enter. Expect `aria-expanded="true"` and the "Agenda" link visible. Press Escape. Expect `aria-expanded="false"` and the button focused.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement the types, components and example data. Create a minimal `/propostas/a` page that renders `SiteHeader` (completed in Task 5).
- [ ] **Step 4:** Run it. Expected: PASS. Run `npm run typecheck`.
- [ ] **Step 5:** Commit `feat: componentes partilhados do site e conteúdo de exemplo`.

### Task 5: Proposta A — "Cartaz"

**Files:**
- Create: `src/components/home/cartaz/home-cartaz.tsx` (+ subcomponentes na mesma pasta, se o ficheiro passar das ~200 linhas)
- Modify: `src/app/propostas/a/page.tsx`
- Test: `tests/e2e/propostas.spec.ts`

**Interfaces:**
- Consumes: Task 4 (`HomeContent`, componentes partilhados), Task 2 (tokens), Task 3 (fotos).
- Produces: `HomeCartaz({ content }: { content: HomeContent })`.

Composição:
- fundo `night`;
- destaque com a fotografia horizontal do futebol a toda a largura e o título em Anton grande;
- data do evento como cartaz de jogo (dia enorme, mês e hora);
- atividades em lista com filetes vermelhos e estado;
- agenda como tabela de cartaz;
- notícias em grelha assimétrica;
- bloco "Ser sócio" vermelho com texto branco;
- contactos.

Motivo gráfico: diagonais do X do emblema, em CSS, decorativas e com `aria-hidden`.

- [ ] **Step 1: Write the failing e2e tests** (`for (const path of ["/propostas/a", "/propostas/b"])`, so they also cover Task 6):
  - one `h1`;
  - `h2`s in this order: "Atividades", "Agenda", "Notícias", "Ser sócio", "Contactos";
  - the planned activity shows "Planeada" and not "Em funcionamento";
  - `document.documentElement.scrollWidth <= window.innerWidth` on the mobile project (long title);
  - every `img` has a non-empty `alt`.
- [ ] **Step 2:** Run it. Expected: FAIL for `/propostas/a` (and `/b`).
- [ ] **Step 3:** Implement `HomeCartaz`. Empty lists render `Sem eventos agendados.` / `Sem notícias publicadas.`.
- [ ] **Step 4:** Add a unit render test (`renderToStaticMarkup`) with `events: []` and `news: []`, asserting both sentences appear. Run the e2e for `/propostas/a`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: proposta A (Cartaz) da página inicial`.

### Task 6: Proposta B — "Jornal da terra"

**Files:**
- Create: `src/components/home/jornal/home-jornal.tsx`
- Modify: `src/app/propostas/b/page.tsx`
- Test: the Task 5 tests (already parameterised), plus the empty-list render test for `HomeJornal`.

**Interfaces:**
- Consumes: as in Task 5.
- Produces: `HomeJornal({ content }: { content: HomeContent })`.

Composição:
- fundo `paper`;
- cabeçalho tipo mancheia de jornal com o emblema, o nome em Fraunces e um filete duplo;
- destaque em duas colunas (texto e fotografia enquadrada com legenda);
- atividades em colunas com filetes;
- agenda em lista com data à esquerda;
- notícias com a primeira em destaque;
- "Ser sócio" como caixa com filete vermelho;
- rodapé.

- [ ] **Steps 1–5:** como na Task 5, para `/propostas/b`. Commit `feat: proposta B (Jornal da terra) da página inicial`.

### Task 7: Capturas, verificação completa e relatório

**Files:**
- Create: `scripts/capturas-propostas.mjs` (Playwright; saída em `capturas-propostas/`, ignorada pelo git, porque mostra pessoas)
- Modify: `.gitignore`, `README.md` (comando `propostas:fotos`)
- [ ] **Step 1:** Run `npm run format:check && npm run check && npm run build && E2E_SKIP_BUILD=1 npx playwright test`. Expected: tudo a passar.
- [ ] **Step 2:** Run `node scripts/capturas-propostas.mjs` against `npm start` (port 3100). Captures: página inteira de cada proposta, a 1440×900 e em Pixel 7, `deviceScaleFactor: 2` no computador.
- [ ] **Step 3:** Look at each capture and fix any visual defect found (overflow, contrast, spacing). Rerun Step 1 if code changed.
- [ ] **Step 4:** Commit `chore: capturas das propostas e verificação`. Push.
- [ ] **Step 5:** Send the captures to the director. Ask for a choice between A and B (or a combination).
