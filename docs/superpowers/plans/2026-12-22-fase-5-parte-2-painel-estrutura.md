# Fase 5, parte 2 — Estrutura do clube no painel: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pôr a Direção a gerir no painel as atividades (com equipas, horários e responsáveis), os
resultados, as pessoas, a direção e os locais, e mostrar os últimos resultados no site.

**Architecture:**
- Mesmo padrão da parte 1, aplicado a cada entidade em `src/lib/admin/<entidade>/`:
  - `schema.ts`: Zod + `parse…Form(fd)`;
  - `queries.ts`: leituras com a sessão;
  - `actions.ts`: Server Actions com `actionGuard` → Zod → escrita com o cliente da sessão → `refreshTags`.
- As páginas ficam em `src/app/admin/(painel)/<secção>/`.
- Equipas, horários e responsáveis vivem na página da atividade, como formulários irmãos e editáveis no
  próprio sítio.

**Tech Stack:** Next.js 16.5 (App Router, cacheComponents, Server Actions, `updateTag`), Supabase (RLS),
Zod 4, Tiptap 3, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-fase-5-parte-2-painel-estrutura-design.md`

## Global Constraints

- **Texto:**
  - interface, mensagens e erros em português europeu;
  - nenhum conteúdo institucional (nomes, datas, horários, resultados) escrito em componentes.
- **Autorização:**
  - cada página chama `requireStaff(minRole)`;
  - cada Server Action chama `actionGuard(minRole)`;
  - funções mínimas:
    - atividades, equipas, responsáveis, pessoas e direção: `"direcao"`;
    - horários, resultados e locais (criar e editar): `"editor"`;
    - eliminar locais: `"direcao"`.
  - As escritas usam `createClient()` de `@/lib/supabase/server`, nunca `admin.ts`.
- **Erros:**
  - eliminação recusada pelo RLS (0 linhas): `DELETE_DENIED`;
  - sessão expirada: `SESSION_EXPIRED`;
  - falha genérica: `SAVE_FAILED`;
  - um erro devolve sempre os `values` escritos.
- **Interface:** tudo funciona a 360 px sem deslocamento horizontal (`hasNoHorizontalScroll`). Os botões
  têm pelo menos 44 px de altura (`min-h-11`).
- **Testes e2e:**
  - os que escrevem dados chamam `test.skip(testInfo.project.name !== "desktop")`;
  - cada spec cria e apaga os seus dados com nomes únicos (`randomUUID().slice(0, 8)`);
  - as asserções no site público filtram pelos nomes únicos.
- **Next 16:** antes de mexer em cache e Server Actions, reler
  `node_modules/next/dist/docs/01-app/02-guides/caching*` e `updateTag`.
- **Antes de concluir:** `npm run format:check`, `npm run check`, `npm run build`, `npm run test:e2e`,
  pgTAP (`npx supabase test db`) e `npm run test:integration`.

## Review Focus

1. **Envio forçado de um editor para uma ação só da Direção.** Deve devolver erro sem gravar.
   - Coberto no Task 3 (pessoa), no Task 5 (atividade) e no Task 6 (equipa).
   - As restantes ações (`saveStaff`, `saveBoardMember`, `move*`) usam o mesmo `actionGuard("direcao")`;
     o RLS recusa-as de qualquer forma.
2. **Eliminar uma equipa ou atividade com resultados.** A cascata apagaria o histórico; tem de ser recusado
   com mensagem. Testado no Task 7 (integração), depois de existirem resultados.
3. **Pessoa sem autorização como responsável ou na direção.** Não pode aparecer no site, nem o nome nem o
   cargo. Task 3 e Task 4 (e2e no site público).
4. **Horário com "a partir de" no futuro.** Aparece com "A partir de …" e nunca como em vigor. Horário com
   "válido até" no passado: não aparece. Task 6.
5. **"Subir" no primeiro elemento ou "Descer" no último.** Não faz nada e não dá erro. Valores repetidos
   de `sort_order` ficam normalizados. Task 1 (unitário).

---

### Task 1: Peças comuns — menu, ordem, endereços e componentes

**Files:**
- Modify:
  - `src/lib/admin/nav.ts`
  - `src/lib/admin/slug-db.ts`
  - `src/lib/admin/media/visibility.ts`
- Create:
  - `src/lib/admin/order.ts`
  - `src/lib/admin/order-db.ts`
  - `src/components/admin/move-buttons.tsx`
  - `src/components/admin/radio-cards.tsx`
  - `src/components/admin/inline-editor.tsx`
- Test:
  - `tests/unit/admin-order.test.ts`
  - `tests/unit/admin-nav.test.ts` (criar, ou alargar se existir)

**Interfaces:**
- Produces:
  - `ADMIN_NAV`, que acrescenta a seguir a Fotografias:
    - `{ href: "/admin/atividades", label: "Atividades", minRole: "editor" }`;
    - `{ href: "/admin/resultados", label: "Resultados", minRole: "editor" }`;
    - `{ href: "/admin/locais", label: "Locais", minRole: "editor" }`;
    - `{ href: "/admin/pessoas", label: "Pessoas", minRole: "direcao" }`;
    - `{ href: "/admin/direcao", label: "Direção", minRole: "direcao" }`.
  - `SluggedTable = "news" | "events" | "activities"`.
  - `ADMIN_PATH` passa a incluir `activities: "/admin/atividades"` e `people: "/admin/pessoas"`.
  - `reorder(ids: string[], id: string, direction: "up" | "down"): string[] | null`:
    - devolve a nova ordem;
    - devolve `null` se `id` não existir ou se já estiver no limite.
  - `orderValues(ids: string[]): { id: string; sort_order: number }[]`, com os valores 10, 20, 30…
  - `moveRow(supabase: Db, table: "activities" | "teams" | "activity_staff" | "board_members", groupFilter: { column: string; value: string } | null, id: string, direction: "up" | "down"): Promise<"ok" | "denied" | "noop">`:
    - em `order-db.ts`;
    - lê os ids do grupo por `sort_order, created_at`;
    - aplica `reorder` e grava cada `sort_order` com `update`;
    - devolve `"denied"` se algum update afetar 0 linhas.
  - `MoveButtons({ id, action, first, last }: { id: string; action: (fd: FormData) => Promise<void>; first: boolean; last: boolean })`:
    - dois `<form action={action}>`, cada um com `name="id"` e `name="direction"` escondidos;
    - botões "Subir" e "Descer" com `aria-label` "Subir «nome»", passado num prop `label`;
    - o botão do limite fica desativado.
  - `RadioCards({ name, legend, options, defaultValue, disabled, onChange? })`, com
    `options: { value: string; label: string; help: string }[]`:
    - `fieldset` e `legend`;
    - cada opção é um `<label>` com `<input type=radio>`, o rótulo e a ajuda.
  - `InlineEditor({ summary, editLabel, openInitially, children })`:
    - client component;
    - mostra o resumo e o botão "Editar" (`aria-expanded`);
    - ao abrir, mostra `children` (o formulário) por baixo;
    - `openInitially` mantém-no aberto depois de um erro.

- [ ] **Step 1: Escrever os testes que falham**

```ts
// tests/unit/admin-order.test.ts
import { describe, expect, it } from "vitest";
import { orderValues, reorder } from "@/lib/admin/order";

describe("reorder", () => {
  it("sobe e desce um elemento", () => {
    expect(reorder(["a", "b", "c"], "b", "up")).toEqual(["b", "a", "c"]);
    expect(reorder(["a", "b", "c"], "b", "down")).toEqual(["a", "c", "b"]);
  });
  it("não faz nada nos limites nem com id desconhecido", () => {
    expect(reorder(["a", "b"], "a", "up")).toBeNull();
    expect(reorder(["a", "b"], "b", "down")).toBeNull();
    expect(reorder(["a", "b"], "z", "up")).toBeNull();
  });
  it("normaliza a ordem em dezenas", () => {
    expect(orderValues(["x", "y"])).toEqual([
      { id: "x", sort_order: 10 },
      { id: "y", sort_order: 20 },
    ]);
  });
});

// tests/unit/admin-nav.test.ts
import { describe, expect, it } from "vitest";
import { navFor } from "@/lib/admin/nav";

describe("navFor", () => {
  it("o editor vê Atividades, Resultados e Locais, mas não Pessoas nem Direção", () => {
    const labels = navFor("editor").map((i) => i.label);
    expect(labels).toEqual(expect.arrayContaining(["Atividades", "Resultados", "Locais"]));
    expect(labels).not.toContain("Pessoas");
    expect(labels).not.toContain("Direção");
  });
  it("a direção vê Pessoas e Direção", () => {
    expect(navFor("direcao").map((i) => i.label)).toEqual(
      expect.arrayContaining(["Pessoas", "Direção"]),
    );
  });
});
```

- [ ] **Step 2: Correr os testes e confirmar a falha**

Run: `npx vitest run tests/unit/admin-order.test.ts tests/unit/admin-nav.test.ts`

Expected: FAIL. O módulo `@/lib/admin/order` não existe e faltam as entradas do menu.

- [ ] **Step 3: Implementar `order.ts`, `order-db.ts`, o menu, `SluggedTable`, `ADMIN_PATH` e os três componentes**

Os componentes não têm teste unitário; são exercitados pelos e2e dos tasks seguintes.

- [ ] **Step 4: Correr os testes e confirmar que passam**

Run: `npx vitest run tests/unit/admin-order.test.ts tests/unit/admin-nav.test.ts && npm run check`

Expected: PASS, com `check` sem erros.

- [ ] **Step 5: Commit**

```bash
git add src/lib/admin src/components/admin tests/unit
git commit -m "feat(admin): peças comuns da parte 2 (ordem, menu, opções, edição no sítio)"
```

### Task 2: Locais

**Files:**
- Create:
  - `src/lib/admin/locations/schema.ts`
  - `src/lib/admin/locations/queries.ts`
  - `src/lib/admin/locations/actions.ts`
  - `src/components/admin/location-form.tsx`
  - `src/app/admin/(painel)/locais/page.tsx`
  - `src/app/admin/(painel)/locais/novo/page.tsx`
  - `src/app/admin/(painel)/locais/[id]/page.tsx`
- Test:
  - `tests/unit/location-schema.test.ts`
  - `tests/e2e/admin-locais.spec.ts`

**Interfaces:**
- Consumes: `readFields`, `firstErrors`, `ContentFormState`, `actionGuard`, `refreshTags`, `DeleteState`,
  `ConfirmDelete`.
- Produces:
  - `LOCATION_FIELDS = ["name", "address", "maps_url", "notes"] as const`;
  - `parseLocationForm(fd)`, que devolve `{ ok: true; data; values } | { ok: false; fieldErrors; values }`;
  - `findLocationUses(supabase, id): Promise<{ label: string; href: string | null }[]>`:
    - procura em atividades, horários (o rótulo é "Horário de <atividade>", com ligação para a atividade)
      e eventos;
  - `saveLocation(state, fd)` e `deleteLocation(state, fd)`;
  - `listLocationsAdmin(supabase)` e `getLocationAdmin(supabase, id)`.
  - **Regras de validação:**
    - nome com 1–150 caracteres;
    - morada com no máximo 300;
    - mapa vazio ou `https://…` com no máximo 500 (erro: "Use um endereço que comece por https://.");
    - notas com no máximo 1000.
  - **Eliminar:**
    - `actionGuard("direcao")`;
    - se `findLocationUses` não estiver vazio, devolve "Este local está a ser usado em: <lista>. Mude
      primeiro esses conteúdos." (o diálogo lista os usos);
    - em sucesso, redireciona para `/admin/locais?eliminado=1`.
  - **Gravar:** `refreshTags("activities", "events")`.

- [ ] **Step 1: Escrever o teste unitário que falha**

`location-schema.test.ts` cobre:
- um nome em branco dá o erro "Escreva o nome." em `name`;
- `maps_url` igual a `"http://x.pt"` dá erro em `maps_url`;
- `maps_url` vazio dá `null`;
- uma morada com 301 caracteres dá erro.

- [ ] **Step 2: Confirmar a falha**

Run: `npx vitest run tests/unit/location-schema.test.ts`

Expected: FAIL, porque o módulo não existe.

- [ ] **Step 3: Implementar o esquema, as leituras, as ações, o formulário e as páginas**

- A lista mostra nome e morada, com "Novo local".
- O botão Eliminar só aparece à Direção. O servidor volta a verificar.

- [ ] **Step 4: Escrever o e2e `admin-locais.spec.ts`**

1. **"o editor cria e edita um local":** cria `Campo de teste <id>`, guarda, vê "Guardado.", altera a
   morada e vê-a na lista.
2. **"a direção não consegue eliminar um local em uso":**
   - prepara com `adminClient()` uma atividade em rascunho com `location_id` desse local;
   - no diálogo aparece "Este local está a ser usado em" e o nome da atividade;
   - o local continua na base de dados.
3. **"a direção elimina um local sem uso":** é redirecionada para a lista e o local já não existe.
4. **"o editor não vê Eliminar":** um envio forçado de `deleteLocation` não apaga o local.
   - Reutilizar a técnica da parte 1 (`admin-noticias.spec.ts`, teste do envio forçado).
5. **"a 360 px não há deslocamento horizontal".**

- [ ] **Step 5: Correr o teste e as verificações**

Run: `npx vitest run tests/unit/location-schema.test.ts && npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-locais.spec.ts`

Expected: PASS. Os testes que escrevem dados ficam como skipped no projeto `telemovel`.

- [ ] **Step 6: Commit**

```bash
git add src tests
git commit -m "feat(admin): gestão de locais"
```

### Task 3: Pessoas

**Files:**
- Create:
  - `src/lib/admin/people/schema.ts`
  - `src/lib/admin/people/queries.ts`
  - `src/lib/admin/people/actions.ts`
  - `src/components/admin/person-form.tsx`
  - `src/app/admin/(painel)/pessoas/page.tsx`
  - `src/app/admin/(painel)/pessoas/nova/page.tsx`
  - `src/app/admin/(painel)/pessoas/[id]/page.tsx`
- Test:
  - `tests/unit/person-schema.test.ts`
  - `tests/e2e/admin-pessoas.spec.ts`

**Interfaces:**
- Consumes: `PhotoPicker`, `CheckboxField`, `syncMediaVisibility`, `escapeLike`, `textParam`.
- Produces:
  - `PERSON_FIELDS = ["name", "bio", "photo_media_id", "is_public"] as const`;
  - `parsePersonForm(fd)`:
    - nome com 1–150 caracteres;
    - nota biográfica com no máximo 2000;
    - `is_public` igual a `"on"` → `true`;
  - `personOptions(supabase): Promise<{ value: string; label: string }[]>`, ordenada por nome. As pessoas
    sem autorização levam o sufixo " (não aparece no site)". É usada nos Tasks 4 e 6;
  - `findPersonRoles(supabase, id): Promise<string[]>`, com entradas como `"Direção: Presidente
    (2025–2027)"` e `"Responsável de Futebol: Treinador"`;
  - `savePerson` e `deletePerson`, ambas com `actionGuard("direcao")`.
    - Depois de gravar: `syncMediaVisibility([antiga, nova])` e `refreshTags("board", "activities")`.
    - A ajuda da caixa é a do spec: "Marque só com autorização da própria pessoa (ou do encarregado de
      educação). Sem isto, o nome não aparece no site."
  - A lista tem pesquisa por nome e o selo "Aparece no site" ou "Não aparece no site".
  - A confirmação de eliminar lista `findPersonRoles`: "Também sai de: …".

- [ ] **Step 1: Escrever o teste unitário que falha**

O teste cobre:
- nome vazio dá erro;
- `is_public` ausente dá `false`;
- `"on"` dá `true`;
- `bio` com 2001 caracteres dá erro.

- [ ] **Step 2: Confirmar a falha**

Run: `npx vitest run tests/unit/person-schema.test.ts`

Expected: FAIL.

- [ ] **Step 3: Implementar**

O `ConfirmDelete` ganha um prop opcional `details?: ReactNode`, mostrado por baixo do aviso.

- [ ] **Step 4: Escrever o e2e `admin-pessoas.spec.ts`**

Utilizadores: Direção e editor.

1. **"a direção cria uma pessoa sem autorização e ela não aparece em /sobre":**
   - cria a pessoa;
   - prepara com `adminClient()` um `board_members` dessa pessoa;
   - abre `/sobre` e confirma que o nome único não está lá.
2. **"marcar a autorização faz aparecer em /sobre":** a mesma pessoa, com a caixa marcada e guardada,
   aparece em `/sobre`.
3. **"o editor não tem acesso a /admin/pessoas":** o resultado esperado é o mesmo comportamento que
   `requireStaff` já dá às outras páginas proibidas. Confirmar em `admin-painel.spec.ts` e reutilizar a
   mesma asserção.
4. **"o editor não consegue gravar uma pessoa por envio forçado":** usa a técnica do envio forçado e
   confirma que nada mudou na base de dados.
5. **"eliminar lista os lugares de onde a pessoa sai".**

- [ ] **Step 5: Verificar**

Run: `npx vitest run tests/unit/person-schema.test.ts && npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-pessoas.spec.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src tests
git commit -m "feat(admin): gestão de pessoas com autorização para o site"
```

### Task 4: Direção

**Files:**
- Create:
  - `src/lib/admin/board/schema.ts`
  - `src/lib/admin/board/queries.ts`
  - `src/lib/admin/board/actions.ts`
  - `src/components/admin/board-member-form.tsx`
  - `src/app/admin/(painel)/direcao/page.tsx`
- Test:
  - `tests/unit/board-schema.test.ts`
  - `tests/e2e/admin-direcao.spec.ts`

**Interfaces:**
- Consumes: `personOptions`, `InlineEditor`, `MoveButtons`, `moveRow`.
- Produces:
  - `parseBoardMemberForm(fd)`:
    - `person_id` é um uuid obrigatório ("Escolha a pessoa.");
    - `position` com 1–100 caracteres;
    - `term_label` com 1–50;
  - `listBoardAdmin(supabase): Promise<{ term: string; members: { id; personName; isPublic; position; termLabel; personId }[] }[]>`:
    - agrupado por `term_label`;
    - os grupos seguem a ordem do primeiro `sort_order`;
  - `latestTerm(groups): string`, para propor o mandato no formulário novo;
  - `saveBoardMember`, `deleteBoardMember` e `moveBoardMember(fd): Promise<void>`:
    - todas com `actionGuard("direcao")`;
    - `moveBoardMember` agrupa por `term_label`, chama `revalidatePath` ou redireciona para
      `/admin/direcao`, e faz `refreshTags("board")`.
  - Cada membro é um `InlineEditor`. "Adicionar membro" está no fim de cada grupo e outro no topo para um
    novo mandato.
  - Um membro sem autorização mostra "(não aparece no site)".

- [ ] **Step 1: Escrever o teste unitário que falha**

O teste cobre:
- `person_id` inválido dá "Escolha a pessoa.";
- cargo vazio dá erro;
- mandato com 51 caracteres dá erro.

- [ ] **Step 2: Confirmar a falha**

Run: `npx vitest run tests/unit/board-schema.test.ts`

Expected: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Escrever o e2e `admin-direcao.spec.ts`**

Prepara duas pessoas públicas com nomes únicos.

1. **"acrescenta dois membros ao mesmo mandato e eles aparecem em /sobre por ordem".**
2. **"Descer no primeiro troca a ordem no painel e em /sobre".**
3. **"o botão Subir do primeiro está desativado".**
4. **"editar o cargo atualiza /sobre".**
5. **"eliminar um membro tira-o de /sobre mas a pessoa continua em /admin/pessoas".**

- [ ] **Step 5: Verificar**

Run: `npx vitest run tests/unit/board-schema.test.ts && npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-direcao.spec.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src tests
git commit -m "feat(admin): composição da direção por mandato"
```

### Task 5: Atividades (dados, lista, ordem, eliminar)

**Files:**
- Create:
  - `src/lib/admin/activities/schema.ts`
  - `src/lib/admin/activities/queries.ts`
  - `src/lib/admin/activities/actions.ts`
  - `src/components/admin/activity-form.tsx`
  - `src/app/admin/(painel)/atividades/page.tsx`
  - `src/app/admin/(painel)/atividades/nova/page.tsx`
  - `src/app/admin/(painel)/atividades/[id]/page.tsx`
- Test:
  - `tests/unit/activity-schema.test.ts`
  - `tests/e2e/admin-atividades.spec.ts`

**Interfaces:**
- Consumes:
  - `PublishControls`, `PhotoPicker`, `RichTextEditor`, `RadioCards`, `MoveButtons`;
  - `publicationPatch`, `parseIntent`, `scheduleIso`, `slugField`, `bodyField`, `optionalId`;
  - `slugFromTitle(…, "activities", …)` e `slugInUse`;
  - `syncMediaVisibility`;
  - `locationOptions` (de `src/lib/admin/events/queries.ts`).
- Produces:
  - `ACTIVITY_FIELDS = ["name", "category", "operating_status", "summary", "body", "location_id", "cover_media_id", "slug", "schedule_date", "schedule_time"] as const`;
  - `parseActivityForm(fd)`:
    - nome com 1–120 caracteres;
    - `category` em `desporto | cultura | outro`;
    - `operating_status` em `ativa | planeada | suspensa | inativa`;
    - resumo com no máximo 300 (`excerptField` ajustado);
  - `OPERATING_OPTIONS`: as opções do `RadioCards` com as frases de ajuda. Aqui só a de Planeada é fixa:
    "Ainda não começou. O site mostra-a como planeada." As outras são escritas no mesmo tom:
    - Ativa: "Está a funcionar.";
    - Suspensa: "Parou temporariamente.";
    - Inativa: "Deixou de existir. Fica no histórico.";
  - `hasResults(supabase, { activityId: string } | { teamId: string }): Promise<boolean>`, em
    `src/lib/admin/results/queries.ts` (criado aqui; o Task 7 acrescenta o resto do ficheiro);
  - `getActivityAdmin(supabase, id)`, que devolve os dados, `canEdit` (função ≥ direção), as contagens
    `{ teams, schedules, staff, results }`, e as listas de equipas, horários e responsáveis para o Task 6;
  - `saveActivity` e `deleteActivity`, com `actionGuard("direcao")`:
    - `deleteActivity` recusa quando `results > 0`, com a mensagem exata: "Esta atividade tem resultados
      registados. Retire-a do site ou marque-a como Inativa.";
    - em sucesso, redireciona para `/admin/atividades?eliminada=1`;
  - `moveActivity(fd)`;
  - tags: gravar faz `refreshTags("activities", `activity:${slug}`)`, e também com o endereço antigo
    quando muda.
  - **Página da atividade para o editor:**
    - os campos ficam desativados (`<fieldset disabled>`) e a barra de publicação não aparece;
    - mostra a nota "Só a Direção altera os dados da atividade.";
    - não aparecem "Eliminar" nem os botões de ordem.
  - A confirmação de eliminar mostra "Também são apagados: N equipas, N horários, N responsáveis."

- [ ] **Step 1: Escrever o teste unitário que falha**

O teste cobre:
- uma categoria `"desconhecida"` dá erro em `category`;
- sem `operating_status` dá erro;
- nome com 121 caracteres dá erro;
- um formulário válido devolve `data.operating_status === "planeada"`.

- [ ] **Step 2: Confirmar a falha**

Run: `npx vitest run tests/unit/activity-schema.test.ts`

Expected: FAIL.

- [ ] **Step 3: Implementar**

`saveActivity` copia o fluxo de `saveNews`: endereço, `publicationPatch`, sincronização da fotografia e
redirecionamento depois de criar com `?guardado=<intent>`.

- [ ] **Step 4: Escrever o e2e `admin-atividades.spec.ts`**

1. **"a direção cria uma atividade planeada, publica-a e o site mostra-a como planeada":**
   - em `/atividades/<endereço>` aparece o selo do estado "Planeada" (o texto vem de
     `ActivityStatus`/`src/lib/activities/status.ts`).
2. **"o editor abre a atividade só para leitura":**
   - os campos estão desativados;
   - não há "Publicar";
   - aparece a nota.
3. **"o editor não consegue gravar a atividade por envio forçado":** o nome na base de dados não muda.
4. **"Subir na lista troca a ordem".**
5. **"eliminar uma atividade sem resultados pede confirmação com as contagens e apaga".**
6. **"a 360 px não há deslocamento horizontal".**

- [ ] **Step 5: Verificar**

Run: `npx vitest run tests/unit/activity-schema.test.ts && npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-atividades.spec.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src tests
git commit -m "feat(admin): gestão de atividades"
```

### Task 6: Equipas, horários e responsáveis na página da atividade

**Files:**
- Create:
  - `src/lib/admin/teams/{schema,actions}.ts`
  - `src/lib/admin/schedules/{schema,actions}.ts`
  - `src/lib/admin/staff/{schema,actions}.ts`
  - `src/components/admin/team-section.tsx`
  - `src/components/admin/schedule-section.tsx`
  - `src/components/admin/staff-section.tsx`
- Modify:
  - `src/app/admin/(painel)/atividades/[id]/page.tsx`
  - `src/lib/data/public.ts` (horários: `valid_from`)
  - `src/lib/data/types.ts` (`ScheduleItem.from: string | null`)
  - `src/app/(site)/atividades/[slug]/page.tsx`
- Test:
  - `tests/unit/team-schedule-staff-schema.test.ts`
  - `tests/unit/schedule-validity.test.ts`
  - `tests/e2e/admin-atividade-detalhe.spec.ts`

**Interfaces:**
- Consumes:
  - `getActivityAdmin` (listas e `canEdit`);
  - `personOptions`, `locationOptions`;
  - `InlineEditor`, `MoveButtons`, `moveRow`, `ConfirmDelete`.
- Produces:
  - **`parseTeamForm(fd)`:**
    - nome com 1–120 caracteres;
    - escalão com no máximo 60;
    - época com no máximo 20;
    - competição com no máximo 150;
    - notas com no máximo 1000;
    - `is_active` com a caixa "Em atividade".
  - **`saveTeam`, `deleteTeam` e `moveTeam`:** `actionGuard("direcao")`.
    - `deleteTeam` recusa quando há resultados: "Esta equipa tem resultados registados. Desmarque «Em
      atividade» em vez de a eliminar."
  - **`parseScheduleForm(fd)`:**
    - `weekday` de 1 a 7 ("Escolha o dia.");
    - `start_time` e `end_time` em `HH:MM`;
    - o fim tem de ser depois do início, com o erro "O fim tem de ser depois do início." em `end_time`;
    - `team_id` e `location_id` são opcionais e têm de ser uuid;
    - notas com no máximo 300;
    - `valid_from` e `valid_until` são datas opcionais. Quando `valid_until < valid_from`, dá "«Válido até»
      não pode ser antes de «A partir de»." em `valid_until`;
    - `intent` é `publish | save | unpublish`; `schedule` é recusado.
  - **`saveSchedule` e `deleteSchedule`:** `actionGuard("editor")`.
    - Eliminar com 0 linhas devolve `DELETE_DENIED`.
  - **`parseStaffForm(fd)`:** `person_id` é um uuid ("Escolha a pessoa.") e `role_label` tem 1–100
    caracteres.
  - **`saveStaff`, `deleteStaff` e `moveStaff`:** `actionGuard("direcao")`.
    - A violação da regra de unicidade (código `23505`) dá "Esta pessoa já tem esta função nesta
      atividade."
  - **Cache:** todas as ações fazem `refreshTags("activities", `activity:${slug}`)`. O endereço é lido da
    atividade com a sessão.
  - **No site:** `scheduleVisibility(validFrom: string | null, validUntil: string | null, today: string): "hidden" | "current" | "upcoming"`.
    - Fica em `src/lib/data/schedule.ts`, novo e puro.
    - `getActivity` passa a ler `valid_from`, esconde `"hidden"`, e devolve `from` com a data formatada
      quando é `"upcoming"`.
    - A página mostra "A partir de <d de mês>".
  - **Secções da página da atividade:**
    - cada secção mostra a lista e "Adicionar equipa", "Adicionar horário" ou "Adicionar responsável";
    - o editor vê "Adicionar horário" e "Editar" nos horários; nas equipas e nos responsáveis vê só a
      lista;
    - os estados dos horários aparecem com `StatusBadge`.

- [ ] **Step 1: Escrever os testes unitários que falham**

```ts
// tests/unit/schedule-validity.test.ts
import { describe, expect, it } from "vitest";
import { scheduleVisibility } from "@/lib/data/schedule";

describe("scheduleVisibility", () => {
  const today = "2026-12-22";
  it("sem datas está em vigor", () => expect(scheduleVisibility(null, null, today)).toBe("current"));
  it("termina no passado: escondido", () =>
    expect(scheduleVisibility(null, "2026-12-21", today)).toBe("hidden"));
  it("termina hoje: em vigor", () => expect(scheduleVisibility(null, today, today)).toBe("current"));
  it("começa no futuro: a partir de", () =>
    expect(scheduleVisibility("2027-01-05", null, today)).toBe("upcoming"));
  it("começa hoje: em vigor", () => expect(scheduleVisibility(today, null, today)).toBe("current"));
});
```

`team-schedule-staff-schema.test.ts` cobre:
- fim igual ao início dá o erro em `end_time`;
- `weekday` igual a `"8"` dá erro;
- `valid_until` anterior a `valid_from` dá erro em `valid_until`;
- intenção `schedule` é recusada;
- equipa com nome vazio dá erro;
- responsável sem pessoa dá "Escolha a pessoa.".

- [ ] **Step 2: Confirmar a falha**

Run: `npx vitest run tests/unit/schedule-validity.test.ts tests/unit/team-schedule-staff-schema.test.ts`

Expected: FAIL.

- [ ] **Step 3: Implementar os esquemas, as ações, as secções e a alteração no site**

Rever `tests/integration/public-data.test.ts`, no teste "atividade: horários…". Se ele comparar objetos
inteiros, acrescentar `from: null`.

- [ ] **Step 4: Escrever o e2e `admin-atividade-detalhe.spec.ts`**

Prepara com `adminClient()` uma atividade publicada e uma pessoa pública.

1. **"a direção acrescenta uma equipa, um horário publicado e um responsável, e tudo aparece no site".**
   - Na página pública aparecem o nome da equipa, "Terça-feira" (ou o rótulo de `weekdayLabel(2)`), o
     horário "18:30" e o responsável.
2. **"horário com fim antes do início mostra o erro e mantém os valores".**
3. **"horário com «a partir de» no futuro aparece com «A partir de»".**
4. **"o editor acrescenta um horário mas não vê «Adicionar equipa»".**
5. **"o editor não elimina um horário criado pela direção":** com um envio forçado, recebe
   `DELETE_DENIED`.
6. **"o mesmo responsável com a mesma função duas vezes dá a mensagem de duplicado".**
7. **"o editor não consegue gravar uma equipa por envio forçado":** nada muda na base de dados.

- [ ] **Step 5: Verificar**

Run: `npx vitest run tests/unit && npm run test:integration && npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-atividade-detalhe.spec.ts tests/e2e/atividades.spec.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src tests
git commit -m "feat(admin): equipas, horários e responsáveis na página da atividade"
```

### Task 7: Resultados no painel e no site

**Files:**
- Create:
  - `src/lib/admin/results/{schema,queries,actions}.ts`
  - `src/components/admin/result-form.tsx`
  - `src/components/site/result-list.tsx`
  - `src/lib/data/results.ts` (formatação pura)
  - `src/app/admin/(painel)/resultados/page.tsx`
  - `src/app/admin/(painel)/resultados/novo/page.tsx`
  - `src/app/admin/(painel)/resultados/[id]/page.tsx`
- Modify:
  - `src/lib/data/public.ts` (`getActivity` com `results`)
  - `src/lib/data/types.ts` (`ResultItem`, `ActivityDetail.results`)
  - `src/app/(site)/atividades/[slug]/page.tsx`
- Test:
  - `tests/unit/result-schema.test.ts`
  - `tests/unit/result-format.test.ts`
  - `tests/integration/structure-rules.test.ts`
  - `tests/e2e/admin-resultados.spec.ts`

**Interfaces:**
- Consumes:
  - `RadioCards`, `ConfirmDelete`;
  - `ListFilters`/`Pagination`, `ADMIN_PER_PAGE`;
  - `hasResults` (Task 5, para o teste de integração).
- Produces:
  - **`parseResultForm(fd)`:**
    - `team_id` é um uuid ("Escolha a equipa.");
    - `played_on` é uma data;
    - `kind` é `jogo | classificacao`;
    - num **jogo**:
      - `score_for` e `score_against` são inteiros de 0 a 999, os dois obrigatórios ("Escreva os dois
        resultados.");
      - `opponent` tem no máximo 150 caracteres;
      - `venue` é `casa | fora | neutro`;
      - `result_text` passa a `null`;
    - numa **classificação**:
      - `result_text` tem 1–300 caracteres ("Escreva a classificação.");
      - os marcadores e o local do jogo passam a `null`;
    - `competition` tem no máximo 150 caracteres e as notas no máximo 1000;
    - `intent` é `publish | save | unpublish`.
  - **`teamOptionGroups(supabase): Promise<{ label: string; options: { value: string; label: string }[] }[]>`:**
    - um grupo por atividade;
    - as equipas inativas ficam no fim, com " (inativa)".
  - **`listResultsAdmin(supabase, { activityId, page })`.**
  - **`saveResult` e `deleteResult`:** `actionGuard("editor")`.
    - Depois de criar, redireciona para `/admin/resultados/<id>?guardado=<intent>`.
    - A página mostra "Guardado." e a ligação "Registar outro resultado" para `/admin/resultados/novo`.
    - Invalida `activities` e `activity:<endereço>` da atividade da equipa.
  - **`formatResult(r: { scoreFor: number | null; scoreAgainst: number | null; resultText: string | null }): string`:**
    - devolve `"3–1"` (com travessão meia-risca) ou o texto da classificação.
  - **`VENUE_LABEL = { casa: "Casa", fora: "Fora", neutro: "Neutro" }`.**
  - **`ResultItem`:**

    ```ts
    type ResultItem = {
      playedOn: string;
      team: string;
      opponent: string | null;
      venue: string | null;
      score: string;
      competition: string | null;
    };
    ```

    - `playedOn` vem formatado com `formatNewsDate`;
    - `venue` vem com o rótulo.
  - **`getActivity`:**
    - lê `results` com `team:teams!inner(name, activity_id)`, filtrado por `teams.activity_id = id`;
    - só os publicados, com `published_at <= now`;
    - ordenados por `played_on desc` e limitados a 5;
    - devolve `results: ResultItem[]`.
  - **Na página pública:** a secção "Últimos resultados", com `ResultList`, vem a seguir a "Equipas" e só
    aparece quando há resultados.

- [ ] **Step 1: Escrever os testes unitários que falham**

```ts
// tests/unit/result-format.test.ts
import { describe, expect, it } from "vitest";
import { formatResult } from "@/lib/data/results";

describe("formatResult", () => {
  it("marcador", () =>
    expect(formatResult({ scoreFor: 3, scoreAgainst: 1, resultText: null })).toBe("3–1"));
  it("classificação", () =>
    expect(formatResult({ scoreFor: null, scoreAgainst: null, resultText: "2.º lugar, 100 m" })).toBe(
      "2.º lugar, 100 m",
    ));
});
```

`result-schema.test.ts` cobre:
- num jogo só com `score_for`, dá "Escreva os dois resultados." em `score_against`;
- num jogo, `result_text` vem a `null` mesmo que tenha sido enviado;
- numa classificação sem texto, dá erro em `result_text`;
- `score_for` igual a `"-1"` dá erro;
- sem equipa, dá "Escolha a equipa.";
- a intenção `schedule` é recusada.

- [ ] **Step 2: Confirmar a falha**

Run: `npx vitest run tests/unit/result-schema.test.ts tests/unit/result-format.test.ts`

Expected: FAIL.

- [ ] **Step 3: Implementar o esquema, as leituras, as ações, o formulário, as páginas, `ResultList` e a alteração em `getActivity`**

- [ ] **Step 4: Escrever o teste de integração `tests/integration/structure-rules.test.ts`**

Usa a base local e um utilizador da Direção autenticado, como em `rls.test.ts`.

1. **"getActivity devolve no máximo 5 resultados publicados, do mais recente para o mais antigo":**
   - prepara 6 resultados publicados e 1 em rascunho;
   - o rascunho não aparece;
   - o mais antigo fica de fora.
2. **"deleteActivity recusa quando há resultados".**
3. **"deleteTeam recusa quando há resultados".**

As duas últimas chamam `hasResults` (Task 5), que `deleteActivity` e `deleteTeam` usam, e verificam que a
linha continua na base de dados.

- [ ] **Step 5: Escrever o e2e `admin-resultados.spec.ts`**

Prepara uma atividade publicada com uma equipa.

1. **"o editor regista um jogo no telemóvel e vê-o no site":**
   - usa `page.setViewportSize({ width: 360, height: 780 })` no projeto desktop;
   - preenche e publica;
   - vê "Guardado." e "Registar outro resultado";
   - em `/atividades/<endereço>` aparece "Últimos resultados", "3–1" e o adversário único.
2. **"uma classificação mostra o texto no site".**
3. **"o tipo Classificação esconde os campos do marcador".**
4. **"Retirar do site tira o resultado da página da atividade".**
5. **"o editor não elimina um resultado criado por outra pessoa":** devolve `DELETE_DENIED`.
6. **"a 360 px não há deslocamento horizontal".**

- [ ] **Step 6: Verificar**

Run: `npx vitest run tests/unit && npm run test:integration && npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-resultados.spec.ts tests/e2e/atividades.spec.ts`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src tests
git commit -m "feat: resultados no painel e na página de cada atividade"
```

### Task 8: Relatório e verificação completa

**Files:**
- Create: `docs/06-fase-5-parte-2-estrutura.md`
- Modify: `supabase/tests/database/02_conteudos_test.sql` (só se faltar o caso "o editor não elimina um
  resultado de outro autor")

**Interfaces:**
- Consumes: tudo o que foi feito antes.
- Produces: um relatório com a estrutura do de `docs/05-fase-5-parte-1-painel.md`:
  - o que foi implementado;
  - ficheiros alterados;
  - testes e resultados;
  - problemas;
  - configuração externa pendente.

- [ ] **Step 1: Confirmar no pgTAP o caso do editor e dos resultados**

Run: `grep -n "results" supabase/tests/database/02_conteudos_test.sql`

Se o caso não existir, acrescentar, ao estilo do ficheiro:
1. um resultado criado pela Direção;
2. `delete` com o editor;
3. `is(count, 1)`;
4. atualizar `plan(N)`.

- [ ] **Step 2: Correr a verificação completa**

Run, um comando de cada vez, com o resultado guardado num ficheiro de log:
1. `npm run format:check`
2. `npm run check`
3. `npx supabase test db`
4. `npm run test:integration`
5. `npm run build`
6. `npm run test:e2e`

Expected: tudo passa. Nos e2e não há falhas; os skips são só do projeto `telemovel`.

- [ ] **Step 3: Tirar capturas do painel**

Tirar capturas a 360 px e no computador de:
- `/admin/atividades/<id>`;
- `/admin/resultados/novo`;
- `/admin/direcao`;
- `/atividades/<endereço>` com resultados.

Usar `scripts/capturas-site.mjs` e revê-las.

- [ ] **Step 4: Escrever o relatório e fazer commit**

```bash
git add docs/06-fase-5-parte-2-estrutura.md supabase/tests
git commit -m "docs: relatório da Fase 5, parte 2"
```

## Notas finais

- **Ordem dos tasks:**
  - os Tasks 2, 3 e 4 são independentes entre si;
  - o Task 4 precisa de `personOptions` (Task 3);
  - o Task 6 precisa do Task 5;
  - o Task 7 precisa dos Tasks 5 e 6.
- **Fora do plano, como diz o spec:** programas, ligação do resultado a um evento, coordenadas dos locais,
  SEO por atividade e página pública de resultados.
