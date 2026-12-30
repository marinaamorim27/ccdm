# Fase 5, parte 3 — Galerias: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for
> tracking.

**Objetivo:** o painel passa a ter a secção "Galerias". Lá cria-se uma galeria, carregam-se várias
fotografias de uma vez (com um texto alternativo comum), ordenam-se e publica-se.

**Arquitetura:**
- **Reaproveita o que já existe:**
  - o pipeline de fotografias da parte 1: `requestUpload`, envio direto para o bucket privado,
    `ingestUpload` e `syncMediaVisibility`;
  - os padrões das notícias: `PublishControls`, `ListFilters` e `publicationPatch`;
  - a ordenação da parte 2: `reorder` e `orderValues`.
- **O RLS das galerias já existe:**
  - qualquer editor cria e altera galerias;
  - só o autor ou a Direção eliminam uma galeria;
  - as fotografias de uma galeria só são visíveis ao público quando ela está publicada.
- **Não há migrações**, porque a base de dados já tem tudo o que é preciso.

**Tecnologia:** Next.js 16 (App Router, `cacheComponents`), Supabase (Postgres, RLS, Storage), Zod,
Vitest, Playwright, pgTAP.

**Spec:** `docs/superpowers/specs/2026-12-22-fase-5-parte-3-galerias-design.md`

## Restrições globais

- Interface e mensagens em português europeu.
- Nunca escrever conteúdos institucionais nos componentes.
- Autorização em três camadas:
  - `requireStaff("editor")` em cada página;
  - `actionGuard("editor")` em cada ação;
  - RLS no Postgres.
- O cliente `src/lib/supabase/admin.ts` não se usa nesta parte.
- Uma fotografia só fica pública através de `syncMediaVisibility`. O painel nunca escreve `is_public`
  diretamente.
- Textos fixos (verbatim do spec):
  - "Texto alternativo para estas fotografias"
  - "Fotografias de menores precisam de autorização dos pais."
  - "Acrescente pelo menos uma fotografia antes de publicar."
  - "Uma galeria publicada precisa de pelo menos uma fotografia. Retire-a do site primeiro."
  - "Esta fotografia já está na galeria."
  - "As N fotografias continuam na biblioteca."
- Ajuda do texto alternativo (verbatim): "Descreva o que se vê, por exemplo «Jogo CCDM contra Adversário, 13
  de dezembro». Depois pode melhorar o texto de cada fotografia."
- Limites:
  - 15 MB por ficheiro (`MAX_UPLOAD_BYTES`);
  - dois envios em paralelo;
  - posições de 10 em 10.
- Antes de concluir: `npm run check`, `npm run build` e `npm run test:e2e`.
- Testes e2e que gravam dados correm só no projeto `desktop`. Os testes que limpam dados apagam só o que
  criaram (lição da parte 2).

## Pontos a rever (o que os testes não cobrem diretamente)

1. **A rede do telemóvel cai a meio de 40 envios.** As fotografias que já entraram ficam; as restantes
   aparecem como falhadas, com "Tentar de novo". Isto é coberto pelo teste do ficheiro inválido (Task 3),
   que exercita o mesmo caminho de falha.
2. **A sessão expira durante um carregamento longo.** Cada envio recebe `SESSION_EXPIRED` e é mostrado como
   falhado com essa mensagem, em vez de ficar parado em "A carregar". Teste unitário de
   `summarizeUpload` (Task 3).
3. **Uma fotografia muito grande ou HEIC do iPhone.** `resizeForUpload` já converte; se não conseguir, a
   fotografia falha com a razão e as outras seguem. Coberto pelo mesmo caminho do ponto 1.
4. **Agendar uma galeria sem fotografias.** É recusado como "publicar". Teste unitário de
   `galleryPublishError` (Task 1).
5. **Retirar a capa e depois publicar.** A primeira fotografia passa a ser a capa. Teste unitário de
   `coverForPublish` (Task 1) e verificação no e2e da Task 4.

---

### Task 1: Base — esquema, regras de publicação, validação de ficheiros, menu

**Files:**
- Create:
  - `src/lib/admin/galleries/schema.ts`
  - `src/lib/admin/galleries/rules.ts`
  - `src/lib/admin/media/file-check.ts`
- Modify:
  - `src/lib/admin/nav.ts`
  - `src/lib/admin/media/visibility.ts` (`ADMIN_PATH`)
  - `tests/unit/admin-nav.test.ts`
- Test:
  - `tests/unit/gallery-schema.test.ts`
  - `tests/unit/gallery-rules.test.ts`
  - `tests/unit/file-check.test.ts`

**Interfaces:**
- Produces:
  - **`GALLERY_FIELDS = ["title", "slug", "taken_on", "description", "activity_id", "event_id",
    "seo_title", "seo_description", "scheduled_for"] as const`**
    - Os nomes de `scheduled_for` seguem `NEWS_FIELDS`; confirmar em `src/lib/admin/news/schema.ts`.
  - **`parseGalleryForm(fd)`:** devolve o mesmo formato de `parseNewsForm`, ou seja,
    `{ ok, intent, data, values } | { ok: false, fieldErrors, values }`.
    - `title` usa `titleField`.
    - `slug` usa `slugField`.
    - `taken_on` é uma data `AAAA-MM-DD` ou `null`.
    - `description` tem no máximo 1000 caracteres ("A descrição tem no máximo 1000 caracteres.").
    - `activity_id` e `event_id` usam `optionalId`.
    - Os campos SEO seguem os limites das notícias.
  - **`galleryPublishError(intent: Intent, photoCount: number): string | null`:**
    - devolve "Acrescente pelo menos uma fotografia antes de publicar." quando
      `intent ∈ {publish, schedule}` e `photoCount === 0`;
    - nos outros casos devolve `null`.
  - **`coverForPublish(currentCover: string | null, orderedMediaIds: string[]): string | null`:**
    - devolve a capa atual, se ainda estiver na galeria;
    - se não estiver, devolve a primeira fotografia;
    - se a galeria não tiver fotografias, devolve `null`.
  - **`checkUploadFile(file: { name: string; type: string; size: number }): string | null`:**
    - "«nome» não é uma imagem." quando o tipo não começa por `image/`;
    - "«nome» tem mais de 15 MB." quando o tamanho passa de `MAX_UPLOAD_BYTES`;
    - nos outros casos devolve `null`.
    - Importa `MAX_UPLOAD_BYTES` de `process.ts` só se esse ficheiro puder ir para o cliente. Se não
      puder, define a constante em `file-check.ts` e `process.ts` passa a importá-la daí.
  - **Menu:** `nav.ts` ganha `{ href: "/admin/galerias", label: "Galerias", minRole: "editor" }` logo
    depois de "Fotografias".
  - **`ADMIN_PATH`:** ganha `galleries: "/admin/galerias"` e `gallery_items: "/admin/galerias"`. O id
    usado na ligação é o da galeria (`gallery_id`), que já é o `id` de `MediaUse`.

- [ ] **Step 1: Escrever os testes que falham**
  - **`gallery-rules.test.ts`:**
    - `galleryPublishError("publish", 0)`, `("schedule", 0)`, `("save", 0)` e `("publish", 3)`;
    - `coverForPublish("b", ["a","b"]) === "b"`;
    - `coverForPublish("x", ["a","b"]) === "a"`;
    - `coverForPublish(null, ["a"]) === "a"`;
    - `coverForPublish(null, []) === null`.
  - **`file-check.test.ts`:**
    - um PDF devolve "«a.pdf» não é uma imagem.";
    - uma imagem de 16 MB devolve "«b.jpg» tem mais de 15 MB.";
    - uma imagem de 2 MB devolve `null`.
  - **`gallery-schema.test.ts`:**
    - recusa um título vazio;
    - aceita `taken_on` vazio, que passa a `null`;
    - recusa `taken_on` igual a "ontem";
    - recusa uma descrição com 1001 caracteres;
    - recusa `activity_id` igual a "x".
  - **`admin-nav.test.ts`:** a lista do editor passa a ter "/admin/galerias" logo depois de
    "/admin/fotografias".

- [ ] **Step 2:** Run `npx vitest run tests/unit/gallery-schema.test.ts tests/unit/gallery-rules.test.ts
  tests/unit/file-check.test.ts tests/unit/admin-nav.test.ts` — Expected: FAIL (módulos em falta, menu
  sem Galerias).
- [ ] **Step 3: Implementar os quatro pontos acima.**
- [ ] **Step 4:** Run o mesmo comando — Expected: PASS. Depois, `npx tsc --noEmit` sem erros.
- [ ] **Step 5: Commit** — "feat(admin): base das galerias (esquema, regras e menu)".

### Task 2: Lista, criação, dados e eliminação da galeria

**Files:**
- Create:
  - `src/lib/admin/galleries/queries.ts`
  - `src/lib/admin/galleries/actions.ts`
  - `src/components/admin/gallery-form.tsx`
  - `src/app/admin/(painel)/galerias/page.tsx`
  - `src/app/admin/(painel)/galerias/nova/page.tsx`
  - `src/app/admin/(painel)/galerias/[id]/page.tsx`
- Modify:
  - `src/lib/admin/events/queries.ts` (acrescentar `eventOptions`)
  - `src/lib/admin/order-db.ts`
- Test:
  - `tests/e2e/admin-galerias.spec.ts` (criar o ficheiro, com estes casos)
  - `supabase/tests/database/02_conteudos_test.sql`

**Interfaces:**
- Consumes (Task 1): `parseGalleryForm`, `galleryPublishError`, `coverForPublish`.
- Produces:
  - **`listGalleriesAdmin(supabase, { q, status, page })`:**
    - devolve `{ items: { id, title, takenOn, display, photoCount, coverThumbUrl }[], totalPages }`;
    - ordena por `taken_on desc nulls last` e depois por `created_at desc`;
    - a pesquisa é por título (`ilike` com `escapeLike`).
  - **`getGalleryAdmin(supabase, session, id)`:** devolve `GalleryEditable` com:
    - `id`, `values: GalleryValues`, `status`, `display`, `publishedAt`, `slug`, `coverMediaId`;
    - `canDelete`: Direção ou autor;
    - `items: GalleryItemAdmin[]`, onde `GalleryItemAdmin = { mediaId, thumbUrl, alt, caption, position }`;
    - os itens vêm ordenados por `position` e depois por `created_at`.
  - **`galleryItemIds(supabase, galleryId): Promise<string[]>`:** os `media_id` pela mesma ordem.
  - **`eventOptions(supabase)`:** devolve `{ value, label }[]`.
    - O rótulo é o título seguido da data por extenso. Exemplo: "Torneio de Natal (13 de dezembro de
      2026)".
    - Os eventos vêm do mais recente para o mais antigo, no máximo 200.
  - **`createGallery(_, fd)`:**
    - recebe só `title`, `taken_on` e `description`;
    - no formulário, `taken_on` vem por omissão com o dia de hoje em Lisboa (`lisbonDate(new Date())`);
    - cria a galeria em rascunho, com um endereço gerado por `uniqueSlug(supabase, "galleries", …)`;
    - redireciona para `/admin/galerias/<id>?criada=1`.
  - **`saveGallery(_, fd)`:**
    1. chama `actionGuard("editor")`;
    2. faz `parseGalleryForm`;
    3. aplica `galleryPublishError(intent, count)`; em erro, devolve-o no campo `form`;
    4. com publish ou schedule, grava `cover_media_id = coverForPublish(…)`;
    5. aplica `publicationPatch`;
    6. chama `syncMediaVisibility` com todas as fotografias da galeria e com a capa;
    7. invalida a cache com `refreshTags("galleries", "gallery:<slug>")`; se o endereço mudou, invalida
       também o antigo.
  - **`deleteGallery(_, fd)`:**
    1. lê os `media_id` antes de apagar;
    2. apaga; se 0 linhas forem apagadas, devolve `DELETE_DENIED`;
    3. chama `syncMediaVisibility` com essas fotografias;
    4. invalida a cache;
    5. redireciona para `/admin/galerias?eliminada=1`.
  - **`writeGalleryOrder(supabase, galleryId, mediaIds): Promise<"ok"|"denied">`** em `order-db.ts`:
    grava `position` com `orderValues`, filtrando por `gallery_id` e `media_id`.

- [ ] **Step 1: Escrever o e2e que falha (`admin-galerias.spec.ts`, projeto desktop)**
  1. **"o editor cria uma galeria e publicar sem fotografias é recusado":**
     - em `/admin/galerias`, clica "Nova galeria", preenche o título e grava;
     - chega a `/admin/galerias/<id>`, com o estado "Rascunho";
     - clica "Publicar" e aparece "Acrescente pelo menos uma fotografia antes de publicar.";
     - na base de dados, o estado continua `draft`.
  2. **"o editor não elimina a galeria de outra pessoa (envio forçado)":** segue o padrão de
     `captureAction`/`replayAction` da parte 2.
     - Prepara duas galerias do editor 2, o alvo e o isco.
     - A Direção captura a eliminação do isco e troca o id pelo do alvo.
     - O editor repete o pedido: a resposta contém `DELETE_DENIED` e o alvo continua na base de dados.
     - A Direção repete o mesmo pedido, e o alvo é apagado.
  3. **"a 360 px não há deslocação horizontal":** verifica `/admin/galerias` e `/admin/galerias/nova`.

- [ ] **Step 2: Acrescentar ao pgTAP**
  - Na secção de dados, cria uma galeria com `created_by = pg_temp.id('direcao')`.
  - Na secção do editor:
    - executa `delete` sobre essa galeria;
    - verifica com `is(count, 1, 'o editor não elimina uma galeria de outro autor')`.

  Run: `npx supabase test db` — Expected: PASS. O caso deve passar logo, porque o RLS já existe.
- [ ] **Step 3:** Run `npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-galerias.spec.ts`
  — Expected: FAIL (a rota `/admin/galerias` não existe).
- [ ] **Step 4: Implementar.**
  - **Páginas:** seguem `noticias/`:
    - um `Suspense` com um componente interno que chama `requireStaff("editor")`;
    - `metadata` com `robots` noindex.
  - **Página `[id]`:** mostra só o bloco "Dados" e a secção "Eliminar galeria", esta só se `canDelete`.
    - "Eliminar galeria" usa `ConfirmDelete` com
      `details=<p>As {n} fotografias continuam na biblioteca.</p>`.
  - **`gallery-form.tsx`:**
    - os campos do spec, com "Mais opções" para o endereço e o SEO;
    - `PublishControls`;
    - atividade e evento escolhidos em `SelectField`, a partir de `activityOptions` e `eventOptions`.
- [ ] **Step 5:** Run o comando do Step 3 — Expected: PASS.
- [ ] **Step 6: Commit** — "feat(admin): lista, criação e dados das galerias".

### Task 3: Carregar várias fotografias com texto comum

**Files:**
- Create:
  - `src/components/admin/gallery-uploader.tsx`
  - `src/lib/admin/galleries/upload.ts`, com a lógica pura do progresso
- Modify:
  - `src/lib/admin/galleries/actions.ts` (`addUploadToGallery`)
  - `src/app/admin/(painel)/galerias/[id]/page.tsx`
  - `tests/e2e/admin-galerias.spec.ts`
- Test:
  - `tests/unit/gallery-upload.test.ts`
  - `tests/integration/galleries.test.ts`

**Interfaces:**
- Consumes:
  - de `src/lib/admin/media/`: `requestUpload`, `resizeForUpload` e `ingestUpload(supabase, { uploadPath,
    alt })`;
  - da Task 1: `checkUploadFile`;
  - da Task 2: `galleryItemIds`.
- Produces:
  - **`addUploadToGallery(galleryId: string, uploadPath: string, alt: string): Promise<{ ok: true } |
    { ok: false; error: string }>`**, uma ação chamada diretamente, não um formulário:
    1. chama `actionGuard("editor")`; sem sessão devolve a mensagem `SESSION_EXPIRED` do guard;
    2. valida os uuids e o texto alternativo (1–300 caracteres): "Escreva o texto alternativo.";
    3. confirma que a galeria existe; se não existir, devolve "Esta galeria já não existe.";
    4. chama `ingestUpload`;
    5. insere o item com `position = max(position) + 10` (10 se for o primeiro);
    6. se a galeria estiver publicada, chama `syncMediaVisibility([mediaId])` e invalida a cache;
    7. se o item não puder ser inserido, apaga a fotografia acabada de criar, para não deixar órfãos.
  - **`runUploads<T>(files: T[], worker: (file: T) => Promise<string | null>, concurrency = 2,
    onProgress?: (done: number) => void): Promise<{ file: T; error: string }[]>`** em `upload.ts`:
    - corre no máximo `concurrency` envios ao mesmo tempo;
    - uma exceção de `worker` conta como erro com a mensagem "Falhou o envio.".
  - **`summarizeUpload(total: number, failed: { name: string; error: string }[]): string`:**
    - sem falhas: "40 fotografias acrescentadas." (no singular, "1 fotografia acrescentada.");
    - com falhas: "38 acrescentadas; 2 falharam:". Com uma só falha, "2 acrescentadas; 1 falhou:".
  - **`GalleryUploader({ galleryId })`:**
    - um input `multiple` com `accept="image/*"` e o rótulo "Escolher fotografias";
    - o campo de texto alternativo obrigatório, com a ajuda verbatim;
    - o aviso dos menores;
    - o botão "Carregar N fotografias";
    - uma região `aria-live="polite"` que mostra "A carregar X de N…";
    - no fim, `router.refresh()`;
    - se houver falhas, uma lista com o nome e a razão de cada uma, e o botão "Tentar de novo", que
      reenvia só as fotografias que falharam.

- [ ] **Step 1: Escrever os testes que falham**
  - **Unitários:**
    - `runUploads` com 5 ficheiros e um worker que regista quantos envios correm ao mesmo tempo: o máximo
      é 2;
    - um worker que lança uma exceção conta como falha "Falhou o envio.";
    - `summarizeUpload(3, [])` devolve "3 fotografias acrescentadas.";
    - `summarizeUpload(1, [])` devolve "1 fotografia acrescentada.";
    - `summarizeUpload(40, [a, b])` devolve "38 acrescentadas; 2 falharam:";
    - `summarizeUpload(3, [a])` devolve "2 acrescentadas; 1 falhou:";
    - um worker que devolve a mensagem de `SESSION_EXPIRED` faz essa mensagem aparecer como erro do
      ficheiro.
  - **Integração (`galleries.test.ts`, com um utilizador da Direção e o padrão de `structure-rules.test.ts`):**
    - "fotografias de uma galeria publicada ficam públicas; eliminar a galeria volta a torná-las privadas":
      1. insere uma galeria publicada e duas fotografias privadas, com texto alternativo, na biblioteca;
      2. insere os itens e chama `syncMediaVisibility`; as fotografias ficam com `is_public = true`;
      3. apaga a galeria e volta a chamar `syncMediaVisibility`; as fotografias voltam a
         `is_public = false`.
    - Usa ficheiros reais no bucket privado, como no teste das fotografias da parte 1.
  - **e2e:**
    1. **"o editor carrega 3 fotografias de uma vez com o texto comum":**
       - em 360 px, escolhe 3 JPEG (como `jpeg()` de `admin-fotografias.spec.ts`) e escreve o texto comum;
       - clica "Carregar 3 fotografias" e aparece "3 fotografias acrescentadas.";
       - a grelha tem 3 imagens;
       - na base de dados, as 3 fotografias têm o texto comum.
    2. **"um ficheiro inválido falha sozinho":**
       - escolhe 2 JPEG e um `notas.txt` (`text/plain`);
       - aparece "2 acrescentadas; 1 falhou:" e "«notas.txt» não é uma imagem.";
       - a grelha tem 2 imagens.
- [ ] **Step 2:** Run `npx vitest run tests/unit/gallery-upload.test.ts` — Expected: FAIL. Run
  `npm run test:integration` — Expected: o novo teste falha só se `syncMediaVisibility` não tratar
  `gallery_items`. Se passar logo, regista no registo do plano que a regra já existia e que o teste a
  protege.
- [ ] **Step 3: Implementar.** A grelha desta tarefa é mínima: lista as miniaturas e o texto alternativo.
  A Task 4 completa-a.
- [ ] **Step 4:** Run `npx vitest run tests/unit && npm run test:integration && npm run build &&
  E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-galerias.spec.ts` — Expected: PASS.
- [ ] **Step 5: Commit** — "feat(admin): carregar várias fotografias numa galeria".

### Task 4: Grelha — ordem, capa, textos, retirar e juntar da biblioteca; site

**Files:**
- Create: `src/components/admin/gallery-grid.tsx`
- Modify:
  - `src/lib/admin/galleries/actions.ts`
  - `src/app/admin/(painel)/galerias/[id]/page.tsx`
  - `src/lib/data/public.ts`
  - `tests/e2e/admin-galerias.spec.ts`

**Interfaces:**
- Consumes:
  - da Task 2: `writeGalleryOrder`, `galleryItemIds` e `getGalleryAdmin`;
  - `reorder`, `MoveButtons`, `InlineEditor`, `ConfirmDelete` e `PhotoPicker` (este último só para
    procurar na biblioteca).
- Produces: ações. Todas chamam `actionGuard("editor")`, invalidam a cache se a galeria estiver publicada
  e chamam `syncMediaVisibility` quando o conjunto de fotografias muda.
  - **`moveGalleryItem(fd)`:** recebe `gallery_id`, `media_id` e `direction`; usa `reorder` e
    `writeGalleryOrder`.
  - **`setGalleryCover(fd)`:** grava `cover_media_id`, só se a fotografia pertencer à galeria.
  - **`saveGalleryItem(_, fd)`:**
    - `caption` (no máximo 500 caracteres) vai para `gallery_items.caption`;
    - `alt` (1–300 caracteres) vai para `media.alt_text`;
    - devolve `EntityFormState`.
  - **`removeGalleryItem(_, fd)`:**
    - recusa com "Uma galeria publicada precisa de pelo menos uma fotografia. Retire-a do site primeiro."
      se a galeria estiver publicada e só tiver uma fotografia;
    - se a fotografia retirada for a capa, a capa passa a `null`;
    - não apaga a linha da tabela `media`.
  - **`addLibraryPhoto(_, fd)`:**
    - recebe `gallery_id` e `media_id`;
    - se a fotografia já estiver na galeria (código 23505), devolve "Esta fotografia já está na
      galeria.";
    - se a fotografia não tiver texto alternativo, devolve "Esta fotografia não tem texto alternativo.
      Escreva-o primeiro em Fotografias.";
    - acrescenta-a ao fim.
  - **No site:**
    - `getGallery` ordena por `position` e depois por `created_at`;
    - `listGalleries` e `getGallery` usam a primeira fotografia quando a galeria não tem capa: uma
      consulta extra a `gallery_items` só para as galerias sem capa.
- **Grelha (`gallery-grid.tsx`):**
  - 2 colunas abaixo de `sm`, 4 em `md` e 5 em `lg`;
  - por fotografia:
    - a miniatura, com `alt` = texto alternativo;
    - a marca "Capa";
    - `MoveButtons`, com o rótulo do texto alternativo;
    - "Editar", num `InlineEditor`, com a legenda e o texto alternativo; a ajuda do texto alternativo é
      "Muda o texto desta fotografia em todo o site.";
    - "Usar como capa", que não aparece na própria capa;
    - "Retirar da galeria", que usa `ConfirmDelete` com o título "Retirar «alt» da galeria?" e o botão
      "Retirar".
  - Por cima da grelha, o botão "Juntar da biblioteca" abre a pesquisa do `PhotoPicker`. Se o
    `PhotoPicker` não servir sem mudanças, cria-se um `LibrarySearch` que reutiliza `searchPhotos`.

- [ ] **Step 1: Escrever os e2e que falham** (preparam a galeria e as fotografias pela base de dados, com
  ficheiros reais).
  1. **"Subir muda a ordem no site":**
     - com 3 fotografias numa galeria publicada, "Subir" sobre a terceira;
     - em `/galeria/<endereço>`, a ordem dos `alt` passa a ser A, C, B.
  2. **"Usar como capa muda a capa na lista do site":** em `/galeria`, a imagem da galeria tem o `alt` da
     nova capa.
  3. **"Retirar da galeria não apaga a fotografia da biblioteca":** a linha em `media` continua e
     `/admin/fotografias` mostra-a.
  4. **"não retira a última fotografia de uma galeria publicada":** aparece a mensagem do spec.
  5. **"retirar a capa e publicar usa a primeira fotografia":**
     - galeria em rascunho; retira a capa e publica;
     - na base de dados, `cover_media_id` é a primeira fotografia.
  6. **"editar a legenda aparece no site".**
  7. **"juntar da biblioteca a mesma fotografia duas vezes é recusado":** aparece "Esta fotografia já
     está na galeria."
- [ ] **Step 2:** Run `npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-galerias.spec.ts`
  — Expected: FAIL nos casos novos.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** Run `npx vitest run tests/unit && npm run test:integration && npm run build &&
  E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-galerias.spec.ts tests/e2e/galeria.spec.ts`
  — Expected: PASS. Se `galeria.spec.ts` não existir, usa o spec público das galerias que existir; confirma
  o nome com `ls tests/e2e`.
- [ ] **Step 5: Commit** — "feat(admin): ordem, capa e textos das fotografias da galeria".

### Task 5: Verificação completa, capturas e relatório

**Files:**
- Create: `docs/07-fase-5-parte-3-galerias.md`, com a mesma estrutura de `docs/06-fase-5-parte-2-estrutura.md`

- [ ] **Step 1: Correr a verificação completa**, um comando de cada vez, cada um com o seu log:
  1. `npm run format:check`
  2. `npm run check`
  3. `npx supabase test db`
  4. `npm run test:integration`
  5. `npm run build`
  6. `npm run test:e2e`, duas vezes seguidas

  Expected: tudo passa. Os testes saltados são só os do projeto `telemovel`, mais os cinco testes que
  existem só para o telemóvel.
- [ ] **Step 2: Tirar capturas**, a 360 px e no computador, de:
  - `/admin/galerias`;
  - `/admin/galerias/<id>` com fotografias;
  - `/galeria/<endereço>`.

  Usa `scripts/capturas-site.mjs` com uma conta temporária da Direção, apagada no fim, e revê as capturas.
- [ ] **Step 3: Escrever o relatório e fazer commit** — "docs: relatório da Fase 5, parte 3".

## Notas finais

- **Ordem das tarefas:** são sequenciais. A Task 2 precisa da 1, a Task 3 da 2 e a Task 4 da 3.
- **Fora do plano, como diz o spec:**
  - ligação da galeria às páginas de atividade e evento no site;
  - arrastar para ordenar;
  - edição de imagem;
  - programas.
