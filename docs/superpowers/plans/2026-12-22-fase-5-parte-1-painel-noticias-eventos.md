# Fase 5, parte 1 — Painel, notícias, eventos e fotografias: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pôr a direção a gerir notícias, eventos e fotografias no painel `/admin`, por igual no telemóvel e
no computador. O site atualiza-se ao publicar e nenhuma fotografia de rascunho fica pública.

**Architecture:**
- Cada secção tem páginas próprias (Server Components) e Server Actions próprias, que reutilizam peças comuns
  em `src/components/admin/`.
- A lógica de domínio sem React (endereços, estados, datas, texto formatado, fotografias) vive em
  `src/lib/admin/` e `src/lib/richtext/`, com testes unitários.
- Todas as escritas usam o cliente com a sessão do utilizador, sujeito ao RLS.
- As fotografias são enviadas diretamente para o `media-private` com URL assinado, processadas com `sharp`
  numa Server Action e copiadas para o `media-public` só quando usadas em conteúdo publicado.

**Tech Stack:**
- Next.js 16.5.3 (App Router, Cache Components, Server Actions, `updateTag`)
- Supabase (supabase-js, Storage)
- Tiptap 3.35.3
- sharp 0.35.6
- Zod 4
- Vitest
- Playwright

**Spec:** `docs/superpowers/specs/2026-12-22-fase-5-parte-1-painel-noticias-eventos-design.md`

## Global Constraints

- **Português:** interface, mensagens de erro e textos em pt-PT.
- **Sem termos técnicos à vista:**
  - "slug" é "Endereço";
  - "status" é "Estado";
  - "published_at" é "Data de publicação".
- **Sem conteúdos institucionais nos componentes:** apenas textos de interface.
- **Autorização:** `requireStaff("editor")` (de `src/lib/auth/session.ts`) no início de cada página e de
  cada Server Action do painel.
- **Escritas:** sempre com `createClient()` de `src/lib/supabase/server.ts`. **Nunca** com
  `createAdminClient()`.
- **Validação:** Zod no servidor para todos os dados recebidos.
- **Erros:** junto ao campo. Os valores escritos voltam no estado da ação para nada se perder.
- **Tamanhos mínimos:** campos com 44 px de altura e texto de 16 px. Nenhuma página do painel pode ter
  deslocação horizontal em 360 px.
- **Datas:** introduzidas em hora de Lisboa; na base de dados em UTC.
- **Dependências fixas (sem `^`):**
  - `@tiptap/react@3.35.3`
  - `@tiptap/pm@3.35.3`
  - `@tiptap/starter-kit@3.35.3`
  - `sharp@0.35.6`
- **Fotografias:**
  - máximo de 15 MB por envio;
  - tipos aceites: JPEG, PNG, WebP e AVIF, confirmados pelo conteúdo e não pela extensão;
  - guardadas em WebP com o lado maior até 2000 px, sem metadados;
  - texto alternativo obrigatório, com 1 a 300 caracteres.
- **Listas do painel:** 20 por página.
- **Estados mostrados:**

  | Estado | Quando |
  |---|---|
  | Rascunho | `draft` sem data de publicação |
  | Retirado | `draft` com data, ou `archived` |
  | Agendado | `published` com data futura |
  | Publicado | `published` com data igual ou anterior a agora |

- **"Retirar do site":** passa a `draft` e **mantém** `published_at`.
- **Mensagens fixas:**
  - sessão expirada: "A sessão terminou. Abra o painel noutro separador, entre e volte a guardar.";
  - eliminação recusada: "Só pode eliminar conteúdos que criou.".
- **Antes de concluir:** correr `npm run check`, `npm run build` e `npm run test:e2e`.

## Review Focus

1. **Ficheiro que não é imagem**, mesmo com extensão `.jpg`, ou com mais de 15 MB → recusado com
   mensagem clara, e nada fica gravado em `media` nem no Storage. Testado na Tarefa 3.
2. **Fotografia usada em duas notícias publicadas**, uma delas retirada → continua pública. Só sai do
   `media-public` quando não houver nenhum conteúdo publicado a usá-la. Testado na Tarefa 3.
3. **Duas notícias com o mesmo título** → a segunda fica com o endereço `…-2` e não dá erro de duplicado.
   Testado nas Tarefas 1 e 5.
4. **Eliminar na biblioteca uma fotografia em uso** → recusado com a lista de onde está usada. Testado na
   Tarefa 4.
5. **Sessão expirada a meio da edição** → erro com a mensagem fixa e o formulário mantém o texto. Testado
   na Tarefa 5.

---

### Task 1: Lógica de domínio comum

**Files:**
- Modify: `package.json`, `package-lock.json`
- Create:
  - `src/lib/admin/slug.ts`
  - `src/lib/admin/status.ts`
  - `src/lib/richtext/schema.ts`
- Modify: `src/lib/format/dates.ts`
- Test:
  - `tests/unit/admin-slug.test.ts`
  - `tests/unit/admin-status.test.ts`
  - `tests/unit/richtext-schema.test.ts`
  - `tests/unit/dates.test.ts`

**Interfaces:**
- Produces:
  - `slugify(text: string): string` devolve `""` quando não sobra nada; corta em 120 caracteres sem
    deixar hífen no fim.
  - `uniqueSlug(base: string, taken: ReadonlySet<string>): string` devolve `base`, `base-2`, `base-3`, …
  - `type DisplayStatus = "rascunho" | "retirado" | "agendado" | "publicado"`
  - `displayStatus(status: "draft"|"published"|"archived", publishedAt: string|null, now: Date): DisplayStatus`
  - `DISPLAY_STATUS_LABEL: Record<DisplayStatus, string>`, com os rótulos "Rascunho", "Retirado",
    "Agendado" e "Publicado".
  - `parseRichText(input: unknown): { ok: true; doc: RichTextDoc } | { ok: false; error: string }`
    - aceita apenas os nós e as marcas do renderizador;
    - os títulos só têm níveis 2 e 3;
    - as ligações só aceitam `https:` e `mailto:`; uma ligação com outro protocolo **perde a marca** e o
      texto fica;
    - profundidade máxima de 20 e, depois de serializado, no máximo 300 000 bytes;
    - um documento vazio (`""`, `null` ou `{}`) dá `{ type: "doc", content: [] }`.
  - `lisbonInputToIso(date: string /* AAAA-MM-DD */, time: string /* HH:MM */): string | null` devolve
    um ISO em UTC, ou `null` se a data for inválida.
  - `isoToLisbonInput(iso: string): { date: string; time: string }`

- [ ] **Step 1: Instalar as dependências**

Run: `npm install --save-exact @tiptap/react@3.35.3 @tiptap/pm@3.35.3 @tiptap/starter-kit@3.35.3 sharp@0.35.6`

Expected: `package.json` lista as quatro dependências sem `^`.

- [ ] **Step 2: Escrever os testes que falham**

```ts
// admin-slug.test.ts
expect(slugify("Vitória no Dérbi: 3-1 em Macieira!")).toBe("vitoria-no-derbi-3-1-em-macieira");
expect(slugify("   ")).toBe("");
expect(slugify("a".repeat(200)).length).toBeLessThanOrEqual(120);
expect(slugify(`${"a".repeat(119)} b`)).not.toMatch(/-$/);
expect(uniqueSlug("jogo", new Set())).toBe("jogo");
expect(uniqueSlug("jogo", new Set(["jogo", "jogo-2"]))).toBe("jogo-3");

// admin-status.test.ts — now = 2026-12-22T12:00:00Z
expect(displayStatus("draft", null, now)).toBe("rascunho");
expect(displayStatus("draft", "2026-12-01T10:00:00Z", now)).toBe("retirado");
expect(displayStatus("archived", null, now)).toBe("retirado");
expect(displayStatus("published", "2026-12-23T10:00:00Z", now)).toBe("agendado");
expect(displayStatus("published", "2026-12-22T12:00:00Z", now)).toBe("publicado");

// richtext-schema.test.ts
it("remove a ligação javascript: mas mantém o texto");
it("recusa nós desconhecidos (image, codeBlock) com erro");
it("converte heading de nível 1 ou 4 em erro");
it("recusa profundidade 21");
it("aceita o documento de exemplo noticia-longa-exemplo do seed sem a ligação javascript:");
it("documento vazio dá doc sem conteúdo");

// dates.test.ts (acrescentar)
expect(lisbonInputToIso("2026-07-15", "21:30")).toBe("2026-07-15T20:30:00.000Z"); // verão
expect(lisbonInputToIso("2026-12-15", "21:30")).toBe("2026-12-15T21:30:00.000Z"); // inverno
expect(lisbonInputToIso("2026-02-30", "10:00")).toBeNull();
expect(isoToLisbonInput("2026-07-15T20:30:00.000Z")).toEqual({ date: "2026-07-15", time: "21:30" });
```

- [ ] **Step 3: Correr e ver falhar**

Run:
```bash
npx vitest run tests/unit/admin-slug.test.ts tests/unit/admin-status.test.ts tests/unit/richtext-schema.test.ts tests/unit/dates.test.ts
```

Expected: FAIL, porque os módulos e as funções não existem.

- [ ] **Step 4: Implementar**

- `slugify`: NFD e remoção dos diacríticos; minúsculas; tudo o que não seja `[a-z0-9]` passa a hífen;
  hífenes repetidos e das pontas são removidos.
- `lisbonInputToIso`: usar `Intl.DateTimeFormat` com `timeZone: "Europe/Lisbon"` para obter o desvio
  naquela data. Nada de desvios fixos.
- `parseRichText`: percorre o JSON recursivamente e reconstrói **um objeto novo**, sem copiar
  propriedades desconhecidas.

- [ ] **Step 5: Correr e ver passar**

Run: o mesmo comando do Step 3.

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git commit -m "feat(admin): endereços, estados, datas de Lisboa e validação do texto formatado"
```

---

### Task 2: Estrutura do painel

**Files:**
- Create:
  - `src/components/admin/admin-shell.tsx`
  - `src/components/admin/admin-nav.tsx` (client)
  - `src/components/admin/status-badge.tsx`
  - `src/components/admin/content-list.tsx`
  - `src/components/admin/confirm-delete.tsx` (client)
  - `src/lib/admin/nav.ts`
- Modify:
  - `src/app/admin/(painel)/layout.tsx`
  - `src/app/admin/(painel)/page.tsx`
  - `src/components/admin/form-fields.tsx`
- Test:
  - `tests/unit/admin-nav.test.ts`
  - `tests/e2e/admin-painel.spec.ts`
  - `tests/e2e/admin-session.spec.ts` (atualizar o texto esperado)

**Interfaces:**
- Consumes: `DisplayStatus`, `DISPLAY_STATUS_LABEL` e `displayStatus` (Task 1); `StaffSession` e
  `requireStaff` (já existentes).
- Produces:
  - `ADMIN_NAV: { href: string; label: string; minRole: Role }[]`. Nesta parte: Início (`/admin`, editor),
    Notícias (`/admin/noticias`, editor), Eventos (`/admin/eventos`, editor) e Fotografias
    (`/admin/fotografias`, editor).
  - `navFor(role: Role): typeof ADMIN_NAV`
  - `<AdminShell session={StaffSession}>{children}</AdminShell>`. Contém:
    - o menu: lateral a partir de `lg`; abaixo disso, um botão "Menu" com `aria-expanded`;
    - o nome e a função;
    - "Ver site" (abre `/` num novo separador);
    - "Sair".
  - `<StatusBadge status={DisplayStatus} />`
  - `<ContentList items={ContentRow[]} basePath="/admin/noticias" emptyText=... />`. Usa
    `ContentRow = { id, title, status: DisplayStatus, date: string|null, author: string|null }`. É uma
    tabela a partir de `md`, com cartões abaixo. O título liga a `${basePath}/${id}`.
  - `<ListFilters q status />`: formulário GET com pesquisa e um `select` de estado.
  - `<Pagination page totalPages basePath query />`
  - `<ConfirmDelete title={string} action={(fd: FormData) => Promise<void>} id={string} />`. Abre um
    `<dialog>` com "Eliminar «{title}»? Esta ação não se pode desfazer." e os botões "Eliminar" e
    "Cancelar".
  - `form-fields.tsx` passa a exportar também:
    - `TextField`, `TextArea`, `SelectField` e `CheckboxField`;
    - todos com as props `{ label, name, id?, error?: string, hint?: ReactNode, required? }`;
    - todos com `aria-invalid` e `aria-describedby` ligados ao erro e à ajuda.
  - Página `/admin`: h1 "Painel de gestão"; botões "Nova notícia" e "Novo evento"; "Editado
    recentemente" (as 5 últimas notícias e os 5 últimos eventos por `updated_at`, com o estado).

- [ ] **Step 1: Escrever os testes que falham**

```ts
// admin-nav.test.ts
expect(navFor("editor").map((i) => i.href)).toEqual(["/admin", "/admin/noticias", "/admin/eventos", "/admin/fotografias"]);

// admin-painel.spec.ts (editor criado com createTestUser; cookies como em admin-session.spec.ts)
test("o editor vê o menu com Notícias, Eventos e Fotografias e os atalhos");
test("no telemóvel o menu abre num botão e não há deslocação horizontal em 360 px");
// No computador: scrollWidth <= clientWidth em /admin.
// No projeto telemovel: viewport 360x780, depois clicar "Menu" e ver as ligações.
```

- [ ] **Step 2: Correr e ver falhar**

Run:
```bash
npx vitest run tests/unit/admin-nav.test.ts && npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-painel.spec.ts
```

Expected: FAIL.

- [ ] **Step 3: Implementar as peças e as páginas**

O layout chama `requireStaff("editor")` dentro do `Suspense`, como agora, e envolve o conteúdo em
`AdminShell`.

- [ ] **Step 4: Correr e ver passar**

Run: o mesmo comando do Step 2, mais `tests/e2e/admin-session.spec.ts`.

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(admin): estrutura do painel com menu por função e página inicial"
```

---

### Task 3: Fotografias no servidor

**Files:**
- Create:
  - `src/lib/admin/media/process.ts`
  - `src/lib/admin/media/visibility.ts`
  - `src/lib/admin/media/ingest.ts`
  - `src/lib/admin/media/actions.ts` (`"use server"`)
  - `src/lib/admin/cache.ts`
- Test:
  - `tests/unit/media-process.test.ts`
  - `tests/unit/media-visibility.test.ts`
  - `tests/integration/media-pipeline.test.ts`

**Interfaces:**
- Produces:
  - `MAX_UPLOAD_BYTES = 15 * 1024 * 1024`, `MAX_EDGE = 2000`
  - `processImage(input: Buffer): Promise<{ data: Buffer; width: number; height: number }>`
    - usa `sharp(input, { failOn: "error" }).rotate().resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 })`;
    - não chama `withMetadata`;
    - lança `MediaError("Este ficheiro não é uma imagem JPEG, PNG, WebP ou AVIF.")` quando o tipo real é
      outro;
    - lança `MediaError("A fotografia tem mais de 15 MB.")` quando o tamanho é excedido.
  - `MEDIA_REFERENCES`: a lista fixa de referências, cada uma `{ table, column, publishable: boolean }`:
    - `news.cover_media_id`
    - `events.cover_media_id`
    - `activities.cover_media_id`
    - `programs.cover_media_id`
    - `galleries.cover_media_id`
    - `pages.cover_media_id`
    - `people.photo_media_id` (publicada quando `is_public`)
    - `gallery_items.media_id` (através da galeria)
  - `shouldBePublic(uses: { published: boolean }[]): boolean`: é pública se alguma utilização estiver
    publicada. Uma utilização "agendada" (`published` com data futura) **conta como publicada**, como
    decidido no desenho.
  - `findMediaUses(supabase, mediaId): Promise<MediaUse[]>`, com
    `MediaUse = { table; id; label: string; published: boolean }`.
  - `syncMediaVisibility(supabase, mediaIds: (string|null|undefined)[]): Promise<void>`
    - ignora valores nulos e repetidos;
    - se a fotografia deve ser pública e está no bucket privado: `copy(path, path, { destinationBucket: "media-public" })` e depois `update media set bucket='media-public', is_public=true`;
    - no caso contrário: `remove` do `media-public` e depois `update bucket='media-private', is_public=false`;
    - **nunca** apaga o objeto do `media-private`.
  - `ingestUpload(supabase, input: { uploadPath: string; alt: string; caption?: string; credit?: string }): Promise<{ id: string }>`
    - `uploadPath` tem de começar por `envios/`;
    - descarrega do `media-private`, chama `processImage`, grava em `fotografias/<uuid>.webp` e apaga o
      envio;
    - insere a linha em `media` com `mime_type: "image/webp"`, largura, altura e tamanho;
    - se algum passo falhar, apaga o que já gravou.
  - `MediaError extends Error`
  - `MEDIA_DEPENDENT_TAGS = ["news", "events", "activities", "galleries", "pages", "board"]`
  - `refreshTags(...tags: string[]): void`, em `cache.ts`, chama `updateTag` de `next/cache` para cada
    etiqueta.
  - Server Actions (todas começam por `requireStaff("editor")`):
    - `requestUpload(): Promise<{ ok: true; path: string; token: string } | { ok: false; error: string }>`
      usa `createSignedUploadUrl("envios/<uuid>.upload")` no `media-private`;
    - `finishUpload(_: MediaFormState, fd: FormData): Promise<MediaFormState>` recebe os campos `path`,
      `alt`, `caption` e `credit`;
    - `updateMedia(_: MediaFormState, fd: FormData): Promise<MediaFormState>` recebe `id`, `alt`,
      `caption` e `credit`, e chama `refreshTags(...MEDIA_DEPENDENT_TAGS)`;
    - `deleteMedia(fd: FormData): Promise<void | { error: string }>` recusa se `findMediaUses` não vier
      vazio, com "Esta fotografia está a ser usada em: {labels}." Se não houver usos, apaga o objeto e a
      linha.
  - `MediaFormState = { status: "idle" } | { status: "ok"; id: string } | { status: "error"; message: string; fieldErrors: Partial<Record<"alt"|"caption"|"credit"|"file", string>> }`

- [ ] **Step 1: Escrever os testes que falham**

```ts
// media-process.test.ts
// Gerar a imagem de teste com sharp({ create }) .jpeg().withExif({ IFD0: { Make: "Teste" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "41/1 20/1 0/1" } })
it("remove EXIF e GPS e devolve WebP", async () => { const out = await processImage(jpegComGps); const meta = await sharp(out.data).metadata(); expect(meta.format).toBe("webp"); expect(meta.exif).toBeUndefined(); });
it("reduz 4000x3000 para 2000x1500");
it("não aumenta uma imagem pequena");
it("recusa texto com extensão jpg: Buffer.from('não sou imagem')");
it("recusa um buffer com mais de 15 MB antes de o descodificar");

// media-visibility.test.ts
expect(shouldBePublic([])).toBe(false);
expect(shouldBePublic([{ published: false }, { published: true }])).toBe(true);

// media-pipeline.test.ts (Supabase local, editor criado com createTestUser e cliente com a sessão dele)
it("ingestUpload grava WebP sem EXIF em fotografias/ e apaga o envio");
it("uma fotografia de rascunho não está acessível pelo URL público (404/400)");
it("ao publicar a notícia, syncMediaVisibility copia para media-public e o URL público responde 200");
it("com duas notícias publicadas a usá-la, retirar uma mantém-na pública; retirar as duas tira-a do media-public");
it("um ficheiro de texto enviado como .jpg é recusado e não fica linha em media nem objeto em fotografias/");
```

- [ ] **Step 2: Correr e ver falhar**

Run:
```bash
npx vitest run tests/unit/media-process.test.ts tests/unit/media-visibility.test.ts && npm run test:integration -- media-pipeline
```

Expected: FAIL.

- [ ] **Step 3: Implementar `process.ts`, `visibility.ts`, `ingest.ts`, `cache.ts` e `actions.ts`**

- [ ] **Step 4: Correr e ver passar**

Run: o mesmo comando do Step 2, e depois `npm run test:integration`.

Expected: PASS, sem regressões.

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(admin): processamento de fotografias e visibilidade entre buckets"
```

---

### Task 4: Fotografias na interface

**Files:**
- Create:
  - `src/components/admin/photo-uploader.tsx` (client)
  - `src/components/admin/photo-picker.tsx` (client)
  - `src/lib/admin/media/resize-client.ts`
  - `src/lib/admin/media/queries.ts`
  - `src/app/admin/(painel)/fotografias/page.tsx`
  - `src/app/admin/(painel)/fotografias/[id]/page.tsx`
- Test: `tests/e2e/admin-fotografias.spec.ts`

**Interfaces:**
- Consumes: as Server Actions e `MediaFormState` (Task 3); `TextField` e `ConfirmDelete` (Task 2).
- Produces:
  - `resizeForUpload(file: File, maxEdge = 2560): Promise<Blob>`, em JPEG com qualidade 0,9, por
    `createImageBitmap` e `canvas`. Se o browser não conseguir ler a imagem, devolve o ficheiro original e
    o servidor decide.
  - `<PhotoUploader onUploaded={(id: string) => void} />`, em três passos:
    1. o `input type=file` aceita `image/*`, com a etiqueta "Escolher ou tirar fotografia";
    2. aparece a pré-visualização e os campos "Texto alternativo (obrigatório)", com a ajuda "Descreva o
       que se vê, para quem não pode ver a imagem.", "Legenda" e "Crédito";
    3. o botão "Carregar" chama `requestUpload`, envia com `uploadToSignedUrl` (cliente do browser de
       `src/lib/supabase/client.ts`) e depois `finishUpload`.
  - `<PhotoPicker name="cover_media_id" initial={PhotoOption|null} />`
    - mostra a capa atual com "Trocar" e "Remover";
    - "Carregar fotografia" abre o `PhotoUploader`;
    - "Escolher da biblioteca" abre um `<dialog>` com as últimas 30 fotografias, pesquisáveis pelo texto
      alternativo;
    - grava o id num `input hidden`.
  - `PhotoOption = { id: string; alt: string; thumbUrl: string }`
  - `listMediaAdmin({ q, page })` e `getMediaAdmin(id)`: as miniaturas usam `thumbUrl`, que é um URL
    assinado de 10 minutos para fotografias privadas e o URL público para as públicas.
  - `/admin/fotografias`: grelha com 20 por página, pesquisa e o carregador no topo.
  - `/admin/fotografias/[id]`:
    - a fotografia;
    - o formulário de texto alternativo, legenda e crédito;
    - "Onde está a ser usada", com ligações para o painel;
    - `ConfirmDelete`, se o utilizador puder eliminar (direção, ou quem a criou).

- [ ] **Step 1: Escrever os testes que falham**

```ts
test("o editor carrega uma fotografia com texto alternativo e vê-a na biblioteca"); // setInputFiles com JPEG gerado por sharp
test("sem texto alternativo, o carregamento mostra o erro junto ao campo e não grava");
test("editar o texto alternativo guarda e mostra 'Guardado'");
test("eliminar uma fotografia em uso é recusado com a lista de onde está usada"); // usar uma notícia criada pelo adminClient com cover_media_id
test("eliminar uma fotografia sem uso remove-a da biblioteca");
test("no telemóvel (360 px) a biblioteca e o carregador não têm deslocação horizontal");
```

- [ ] **Step 2: Correr e ver falhar**

Run: `npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-fotografias.spec.ts`

Expected: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Correr e ver passar**

Run: o mesmo comando do Step 2.

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(admin): carregar, escolher e gerir fotografias"
```

---

### Task 5: Editor de texto e notícias

**Files:**
- Create:
  - `src/components/admin/rich-text-editor.tsx` (client)
  - `src/components/admin/publish-controls.tsx` (client)
  - `src/lib/admin/content-form.ts`
  - `src/lib/admin/news/schema.ts`
  - `src/lib/admin/news/queries.ts`
  - `src/lib/admin/news/actions.ts` (`"use server"`)
  - `src/app/admin/(painel)/noticias/page.tsx`
  - `src/app/admin/(painel)/noticias/nova/page.tsx`
  - `src/app/admin/(painel)/noticias/[id]/page.tsx`
  - `src/components/admin/news-form.tsx` (client)
- Test:
  - `tests/unit/news-schema.test.ts`
  - `tests/unit/content-form.test.ts`
  - `tests/e2e/admin-noticias.spec.ts`

**Interfaces:**
- Consumes:
  - `slugify`, `uniqueSlug`, `parseRichText`, `lisbonInputToIso`, `isoToLisbonInput` e `displayStatus`
    (Task 1);
  - `ContentList`, `ListFilters`, `Pagination`, `ConfirmDelete` e os campos (Task 2);
  - `PhotoPicker` (Task 4);
  - `syncMediaVisibility` e `refreshTags` (Task 3).
- Produces:
  - Em `content-form.ts`:
    - `type Intent = "save" | "publish" | "schedule" | "unpublish"`
    - `parseIntent(fd: FormData): Intent`
    - `publicationPatch(intent, current: { status; published_at } | null, scheduleIso: string | null, now: Date)`, que devolve:

      | `intent` | Resultado |
      |---|---|
      | `save` | mantém o estado |
      | `publish` | `{ status: "published", published_at: current?.published_at ?? null }` (o trigger preenche `now()`) |
      | `schedule` | `{ status: "published", published_at: scheduleIso }`; é obrigatório e pode estar no passado |
      | `unpublish` | `{ status: "draft" }`, sem mexer em `published_at` |

    - `SESSION_EXPIRED = "A sessão terminou. Abra o painel noutro separador, entre e volte a guardar."`
    - `DELETE_DENIED = "Só pode eliminar conteúdos que criou."`
  - `ContentFormState<V> = { status: "idle" } | { status: "saved"; message: "Guardado" | "Publicado" | "Agendado" | "Retirado do site" } | { status: "error"; message: string; fieldErrors: Record<string,string>; values: V }`
  - `newsSchema`, com os campos do formulário:
    - `title`: 1 a 200;
    - `excerpt`: 0 a 300, opcional;
    - `body`: string JSON que passa por `parseRichText`;
    - `cover_media_id`: uuid ou vazio;
    - `activity_id`: uuid ou vazio;
    - `slug`: vazio ou `slugify(slug) === slug`, até 120;
    - `schedule_date` e `schedule_time`: obrigatórios quando `intent=schedule`.
  - Server Actions:
    - `saveNews(_: ContentFormState<NewsValues>, fd: FormData)`: cria quando não há `id`, e nesse caso
      redireciona para `/admin/noticias/{id}?guardado=1`; quando há `id`, atualiza.
    - `deleteNews(fd: FormData)`: `.delete().eq("id", id).select("id")`. Se não apagar nenhuma linha,
      devolve `DELETE_DENIED`. Se apagar, sincroniza a capa, atualiza as etiquetas e redireciona para
      `/admin/noticias`.
  - Depois de cada gravação: `syncMediaVisibility(supabase, [coverAntigo, coverNovo])` e
    `refreshTags("news")`.
  - Sessão expirada: se `requireStaff` redirecionar, não há valores para devolver. Por isso a ação verifica
    primeiro `getClaims()`; sem sessão, devolve `{ status: "error", message: SESSION_EXPIRED, values }`
    antes de chamar `requireStaff`.
  - `<RichTextEditor name="body" initial={RichTextDoc} />`
    - StarterKit com `heading: { levels: [2, 3] }`;
    - sem `code`, `codeBlock`, `strike`, `underline` nem `horizontalRule`;
    - `link: { protocols: ["https", "mailto"], autolink: false, openOnClick: false }`;
    - barra de ferramentas com botões de 44 px e `aria-pressed`: Negrito, Itálico, Título, Subtítulo,
      Lista, Lista numerada, Citação, Ligação;
    - a ligação é pedida num campo próprio, que recusa outros protocolos;
    - grava `JSON.stringify(editor.getJSON())` num `input hidden`.
  - `<PublishControls state={DisplayStatus} canDelete={boolean} deleteSlot={ReactNode} />`
    - os botões são `submit` com `name="intent"`;
    - "Guardar rascunho" ou "Guardar alterações" (quando publicado), "Publicar", "Agendar…" (mostra a data
      e a hora, com o aviso "A fotografia de capa fica pública a partir de agora.") e "Retirar do site"
      (só quando publicado ou agendado);
    - no telemóvel ficam fixos no fundo do ecrã;
    - um aviso `beforeunload` aparece só quando há alterações por guardar.
  - Formulário da notícia:
    - Título, Resumo, Texto, Fotografia de capa e Atividade (`select` das atividades existentes);
    - "Mais opções", recolhido: "Endereço", com o prefixo `/noticias/` e o aviso de mudança quando já
      publicada;
    - "Data de publicação", só de leitura quando já existe.
  - Lista `/admin/noticias`: `ContentList` com pesquisa (`ilike` no título), filtro por estado e 20 por
    página, ordenada por `updated_at desc`.

- [ ] **Step 1: Escrever os testes que falham**

```ts
// content-form.test.ts
expect(publicationPatch("unpublish", { status: "published", published_at: "2026-12-01T10:00:00Z" }, null, now)).toEqual({ status: "draft" });
expect(publicationPatch("publish", null, null, now)).toEqual({ status: "published", published_at: null });
expect(publicationPatch("publish", { status: "draft", published_at: "2026-12-01T10:00:00Z" }, null, now)).toEqual({ status: "published", published_at: "2026-12-01T10:00:00Z" });
expect(() => publicationPatch("schedule", null, null, now)).toThrow();

// news-schema.test.ts
it("título vazio dá erro 'Escreva o título.'");
it("endereço com maiúsculas ou acentos dá erro");
it("agendar sem data dá erro junto a schedule_date");
it("body com javascript: é aceite sem a ligação");

// admin-noticias.spec.ts (editor A e editor B; direção D)
test("editor cria rascunho, publica com fotografia e a notícia aparece em /noticias sem esperar");
test("duas notícias com o mesmo título ficam com endereços diferentes (-2)");
test("retirar do site esconde a notícia em /noticias e a fotografia deixa de responder no URL público");
test("agendar para amanhã mostra 'Agendado' e a notícia não aparece no site");
test("editor B não vê 'Eliminar' na notícia do editor A; pedido direto à ação devolve a mensagem de recusa"); // chamar deleteNews pela página com o botão injetado: page.evaluate a submeter um form com o id
test("a direção elimina a notícia do editor A após confirmar");
test("sessão expirada: limpar cookies, guardar → mensagem de sessão e o título continua no campo");
test("telemóvel 360 px: formulário sem deslocação horizontal e botões de publicação visíveis");
```

- [ ] **Step 2: Correr e ver falhar**

Run:
```bash
npx vitest run tests/unit/news-schema.test.ts tests/unit/content-form.test.ts && npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-noticias.spec.ts
```

Expected: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Correr e ver passar**

Run: o mesmo comando do Step 2.

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(admin): editor de texto e gestão de notícias"
```

---

### Task 6: Eventos

**Files:**
- Create:
  - `src/lib/admin/events/schema.ts`
  - `src/lib/admin/events/queries.ts`
  - `src/lib/admin/events/actions.ts`
  - `src/components/admin/event-form.tsx`
  - `src/app/admin/(painel)/eventos/page.tsx`
  - `src/app/admin/(painel)/eventos/novo/page.tsx`
  - `src/app/admin/(painel)/eventos/[id]/page.tsx`
- Test:
  - `tests/unit/event-schema.test.ts`
  - `tests/e2e/admin-eventos.spec.ts`

**Interfaces:**
- Consumes: tudo o que a Task 5 consome, mais `content-form.ts`, `RichTextEditor` e `PublishControls`
  (Task 5).
- Produces:
  - `eventSchema`:
    - `title`, `excerpt`, `body`, `cover_media_id`, `activity_id` e `slug`, como na notícia;
    - `start_date`: obrigatório;
    - `start_time`: obrigatório, exceto com `all_day`;
    - `end_date` e `end_time`: opcionais;
    - `all_day`: checkbox;
    - `location_id`: uuid ou vazio;
    - `location_note`: 0 a 200.
  - Regras do evento:
    - com `all_day`, o início é guardado às 00:00 de Lisboa e o fim (se existir) às 23:59 do dia final;
    - um fim antes do início dá o erro em `end_date`: "O fim tem de ser depois do início.";
    - um fim só com data e sem hora, num evento que não é de dia inteiro, usa a hora do início.
  - `saveEvent`, `deleteEvent`: mesmo contrato da notícia, com a etiqueta `events` e o caminho
    `/admin/eventos`.
  - Lista `/admin/eventos`:
    - mostra a data do evento (não a data de publicação);
    - filtro adicional "Próximos" ou "Passados", com "Próximos" por omissão;
    - ordenada por `starts_at`.
  - Local: `select` com os locais existentes, mais o campo "Ou escreva o local".

- [ ] **Step 1: Escrever os testes que falham**

```ts
// event-schema.test.ts
it("fim antes do início: erro em end_date");
it("dia inteiro sem hora é válido e guarda 00:00 de Lisboa (2026-07-15 → 2026-07-14T23:00:00.000Z)");
it("início em hora de verão converte para UTC correto");
it("fim só com data usa a hora do início");

// admin-eventos.spec.ts
test("editor cria e publica um evento com local da lista; aparece em /agenda");
test("fim antes do início mostra o erro junto ao campo e mantém o título e o texto");
test("evento de dia inteiro aparece em /agenda sem hora");
test("a lista do painel mostra próximos por omissão e passados no filtro");
```

- [ ] **Step 2: Correr e ver falhar**

Run:
```bash
npx vitest run tests/unit/event-schema.test.ts && npm run build && E2E_SKIP_BUILD=1 npx playwright test tests/e2e/admin-eventos.spec.ts
```

Expected: FAIL.

- [ ] **Step 3: Implementar**

- [ ] **Step 4: Correr e ver passar**

Run: o mesmo comando do Step 2.

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(admin): gestão de eventos"
```

---

### Task 7: Verificação final e relatório

**Files:**
- Create: `docs/05-fase-5-parte-1-painel.md`
- Modify: `README.md` (secção do painel), se necessário.

- [ ] **Step 1: Correr a verificação completa**

Run:
```bash
npm run format:check && npm run check && npx supabase test db && npm run test:integration && npm run build && npm run test:e2e
```

Expected: tudo passa.

- [ ] **Step 2: Fazer as capturas e revê-las**

Capturas (computador e telemóvel) de:
- `/admin`
- `/admin/noticias`
- uma notícia em edição
- `/admin/eventos`
- `/admin/fotografias`

Usar uma sessão de editor (`scripts/capturas-site.mjs` aceita cookies via `CAPTURA_COOKIES`; acrescentar
este suporte).

- [ ] **Step 3: Escrever o relatório**

Com as secções: o que foi feito, ficheiros, testes, problemas e configuração externa (nenhuma nova
esperada).

- [ ] **Step 4: Commit e push**

```bash
git commit -m "docs: relatório da Fase 5, parte 1"
```
