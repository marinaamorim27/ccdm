import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { adminClient } from "../support/supabase";
import { clickAndSave, captureAction, replayAction } from "./support/actions";
import {
  createStaff,
  hasNoHorizontalScroll,
  openMoreOptions,
  removeStaff,
  staffPage,
  type StaffUser,
} from "./support/staff";

const DELETE_DENIED = "Só pode eliminar conteúdos que criou.";

let editor: StaffUser | undefined;
let editor2: StaffUser | undefined;
let direcao: StaffUser | undefined;
const tag = randomUUID().slice(0, 8);
const unique = (label: string) => `${label} ${tag}-${randomUUID().slice(0, 4)}`;

test.beforeAll(async () => {
  [editor, editor2, direcao] = await Promise.all([
    createStaff("editor"),
    createStaff("editor"),
    createStaff("direcao"),
  ]);
});

test.afterAll(async () => {
  const admin = adminClient();
  await admin.from("galleries").delete().like("title", `%${tag}%`);
  // As fotografias deste ficheiro têm o marcador na legenda.
  const { data: media } = await admin
    .from("media")
    .select("id, storage_path, variants")
    .like("caption", `%${tag}%`);
  const paths = (media ?? []).flatMap((row) => {
    const thumb = (row.variants as { thumb?: string } | null)?.thumb;
    return [row.storage_path, ...(thumb ? [thumb] : [])];
  });
  if (paths.length) {
    await admin.storage.from("media-private").remove(paths);
    await admin.storage.from("media-public").remove(paths);
  }
  if (media?.length)
    await admin
      .from("media")
      .delete()
      .in(
        "id",
        media.map((row) => row.id),
      );
  await Promise.all([removeStaff(editor), removeStaff(editor2), removeStaff(direcao)]);
});

async function seedGallery(title: string, createdBy: string, published = false) {
  const { data, error } = await adminClient()
    .from("galleries")
    .insert({
      title,
      slug: `teste-${randomUUID().slice(0, 12)}`,
      created_by: createdBy,
      ...(published
        ? {
            status: "published" as const,
            published_at: new Date(Date.now() - 60_000).toISOString(),
          }
        : {}),
    })
    .select("id, slug")
    .single();
  if (error) throw error;
  return data;
}

async function jpeg(color: string) {
  return sharp({ create: { width: 1200, height: 800, channels: 3, background: color } })
    .jpeg()
    .toBuffer();
}

async function chooseFiles(
  page: Page,
  files: { name: string; mimeType: string; buffer: Buffer }[],
) {
  await page.getByLabel("Escolher fotografias").setInputFiles(files);
}

type Seeded = { mediaId: string; alt: string; storagePath: string };

/**
 * Carrega `count` fotografias pela página da galeria e dá a cada uma uma
 * legenda própria (A, B, C…), pela ordem da galeria.
 */
async function seedPhotos(page: Page, galleryId: string, count: number): Promise<Seeded[]> {
  await page.goto(`/admin/galerias/${galleryId}`);
  const colors = ["#aa0000", "#00aa00", "#0000aa", "#aaaa00"];
  await chooseFiles(
    page,
    await Promise.all(
      Array.from({ length: count }, async (_, index) => ({
        name: `f${index}.jpg`,
        mimeType: "image/jpeg",
        buffer: await jpeg(colors[index] ?? "#555555"),
      })),
    ),
  );
  await page.getByLabel("Legenda para estas fotografias").fill(`Foto ${tag}`);
  await page.getByRole("button", { name: /^Carregar \d+ fotografias?$/ }).click();
  await expect(page.getByText(/acrescentadas?\.$/)).toBeVisible({ timeout: 30_000 });
  const admin = adminClient();
  const { data, error } = await admin
    .from("gallery_items")
    .select("media_id, media:media!gallery_items_media_id_fkey(storage_path)")
    .eq("gallery_id", galleryId)
    .order("position");
  if (error) throw error;
  const seeded: Seeded[] = [];
  for (const [index, row] of (data ?? []).entries()) {
    const alt = `${"ABCD"[index]} ${tag}-${randomUUID().slice(0, 4)}`;
    await admin.from("media").update({ caption: alt }).eq("id", row.media_id);
    seeded.push({
      mediaId: row.media_id,
      alt,
      storagePath: (row.media as unknown as { storage_path: string }).storage_path,
    });
  }
  await page.reload();
  return seeded;
}

test.describe("galerias", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  });

  test("o editor cria uma galeria e publicar sem fotografias é recusado", async ({
    browser,
    baseURL,
  }) => {
    const title = unique("Festa de Natal");
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto("/admin/galerias");
    await page.getByRole("link", { name: "Nova galeria" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Nova galeria" })).toBeVisible();
    await page.getByLabel("Título", { exact: true }).fill(title);
    await page.getByRole("button", { name: "Criar galeria" }).click();
    await expect(page).toHaveURL(/\/admin\/galerias\/[0-9a-f-]{36}/);
    await expect(page.getByRole("main").getByText("Rascunho").first()).toBeVisible();

    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(
      page.getByText("Acrescente pelo menos uma fotografia antes de publicar."),
    ).toBeVisible();
    const { data } = await adminClient().from("galleries").select("status").eq("title", title);
    expect(data).toEqual([{ status: "draft" }]);
    await context.close();
  });

  test("o editor carrega 3 fotografias de uma vez com o texto comum", async ({
    browser,
    baseURL,
  }) => {
    const title = unique("Jogo");
    const { id } = await seedGallery(title, editor!.id);
    const alt = `Jogo de teste ${tag}`;
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto(`/admin/galerias/${id}`);
    await expect(page.getByText("Nenhuma fotografia escolhida.")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Carregar/ })).toHaveCount(0);
    await chooseFiles(page, [
      { name: "a.jpg", mimeType: "image/jpeg", buffer: await jpeg("#aa0000") },
      { name: "b.jpg", mimeType: "image/jpeg", buffer: await jpeg("#00aa00") },
      { name: "c.jpg", mimeType: "image/jpeg", buffer: await jpeg("#0000aa") },
    ]);
    await page.getByLabel("Legenda para estas fotografias").fill(alt);
    await page.getByRole("button", { name: "Carregar 3 fotografias" }).click();
    await expect(page.getByText("3 fotografias acrescentadas.")).toBeVisible({ timeout: 30_000 });
    const grid = page.getByRole("region", { name: "Fotografias", exact: true });
    await expect(grid.getByRole("img")).toHaveCount(3);
    const { data } = await adminClient()
      .from("gallery_items")
      .select("media:media!gallery_items_media_id_fkey(caption)")
      .eq("gallery_id", id);
    expect(data?.map((row) => (row.media as unknown as { caption: string }).caption)).toEqual([
      alt,
      alt,
      alt,
    ]);
    expect(await hasNoHorizontalScroll(page)).toBe(true);
    // Sem capa escolhida, a lista do painel mostra a primeira fotografia, como o site.
    await page.goto(`/admin/galerias?q=${encodeURIComponent(title)}`);
    await expect(page.getByRole("link", { name: title }).locator("img")).toHaveCount(1);
    await context.close();
  });

  test("um ficheiro inválido falha sozinho", async ({ browser, baseURL }) => {
    const { id } = await seedGallery(unique("Festa"), editor!.id);
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto(`/admin/galerias/${id}`);
    await chooseFiles(page, [
      { name: "a.jpg", mimeType: "image/jpeg", buffer: await jpeg("#aa0000") },
      { name: "notas.txt", mimeType: "text/plain", buffer: Buffer.from("isto não é uma imagem") },
      { name: "b.jpg", mimeType: "image/jpeg", buffer: await jpeg("#00aa00") },
    ]);
    await page.getByLabel("Legenda para estas fotografias").fill(`Festa ${tag}`);
    await page.getByRole("button", { name: "Carregar 3 fotografias" }).click();
    await expect(page.getByText("2 acrescentadas; 1 falhou:")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("«notas.txt» não é uma imagem.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
    const grid = page.getByRole("region", { name: "Fotografias", exact: true });
    await expect(grid.getByRole("img")).toHaveCount(2);
    await context.close();
  });

  test("carregar sem legenda é aceite e aparece no site", async ({ browser, baseURL }) => {
    const gallery = await seedGallery(unique("Sem texto"), editor!.id, true);
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto(`/admin/galerias/${gallery.id}`);
    await chooseFiles(page, [
      { name: "a.jpg", mimeType: "image/jpeg", buffer: await jpeg("#aa0000") },
    ]);
    await page.getByRole("button", { name: "Carregar 1 fotografia" }).click();
    await expect(page.getByRole("img", { name: "Fotografia 1" })).toBeVisible({ timeout: 30_000 });
    await page.goto(`/galeria/${gallery.slug}`);
    await expect(page.getByRole("link", { name: "Abrir a fotografia 1" })).toBeVisible();
    // Marca a fotografia para a limpeza no fim do ficheiro.
    const { data } = await adminClient()
      .from("gallery_items")
      .select("media_id")
      .eq("gallery_id", gallery.id)
      .single();
    await adminClient()
      .from("media")
      .update({ caption: `Limpar ${tag}` })
      .eq("id", data!.media_id);
    await context.close();
  });

  test("Subir muda a ordem no site", async ({ browser, baseURL }) => {
    const gallery = await seedGallery(unique("Ordem"), editor!.id, true);
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const [a, b, c] = await seedPhotos(page, gallery.id, 3);
    await clickAndSave(page, page.getByRole("button", { name: `Subir «${c!.alt}»` }));
    await expect(page.getByRole("button", { name: `Descer «${b!.alt}»` })).toBeDisabled();
    await page.goto(`/galeria/${gallery.slug}`);
    const alts = await page
      .getByRole("main")
      .getByRole("img")
      .evaluateAll((imgs) => imgs.map((img) => img.getAttribute("alt")));
    expect(alts).toEqual([a!.alt, c!.alt, b!.alt]);
    await context.close();
  });

  test("Usar como capa muda a capa na lista do site", async ({ browser, baseURL }) => {
    const title = unique("Capa");
    const gallery = await seedGallery(title, editor!.id, true);
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const [a, b] = await seedPhotos(page, gallery.id, 2);
    await page.getByRole("button", { name: `Usar como capa «${b!.alt}»` }).click();
    await expect(
      page
        .getByRole("listitem")
        .filter({ has: page.getByText("Capa", { exact: true }) })
        .getByRole("img"),
    ).toHaveAttribute("alt", b!.alt);
    const { data } = await adminClient()
      .from("galleries")
      .select("cover_media_id")
      .eq("id", gallery.id)
      .single();
    expect(data?.cover_media_id).toBe(b!.mediaId);
    await page.goto("/galeria");
    // A imagem da lista é decorativa (alt vazio): o nome do link é o título.
    const cover = page.getByRole("link", { name: title }).locator("img");
    const fileOf = (path: string) => path.split("/").pop()!.replace(".webp", "");
    await expect(cover).toHaveAttribute("src", new RegExp(fileOf(b!.storagePath)));
    expect(await cover.getAttribute("src")).not.toContain(fileOf(a!.storagePath));
    await context.close();
  });

  test("Retirar da galeria não apaga a fotografia da biblioteca", async ({ browser, baseURL }) => {
    const gallery = await seedGallery(unique("Retirar"), editor!.id);
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const [a, b] = await seedPhotos(page, gallery.id, 2);
    await page.getByRole("button", { name: `Retirar da galeria «${a!.alt}»` }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Retirar" }).click();
    const grid = page.getByRole("region", { name: "Fotografias", exact: true });
    await expect(grid.getByRole("img")).toHaveCount(1);
    await expect(grid.getByRole("img")).toHaveAttribute("alt", b!.alt);
    const { data } = await adminClient().from("media").select("id").eq("id", a!.mediaId);
    expect(data).toHaveLength(1);
    await page.goto(`/admin/fotografias?q=${encodeURIComponent(a!.alt)}`);
    await expect(page.getByRole("img", { name: a!.alt })).toBeVisible();
    await context.close();
  });

  test("não retira a última fotografia de uma galeria publicada", async ({ browser, baseURL }) => {
    const gallery = await seedGallery(unique("Ultima"), editor!.id, true);
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const [a] = await seedPhotos(page, gallery.id, 1);
    await page.getByRole("button", { name: `Retirar da galeria «${a!.alt}»` }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Retirar" }).click();
    await expect(
      page.getByText(
        "Uma galeria publicada precisa de pelo menos uma fotografia. Retire-a do site primeiro.",
      ),
    ).toBeVisible();
    const { data } = await adminClient()
      .from("gallery_items")
      .select("media_id")
      .eq("gallery_id", gallery.id);
    expect(data).toHaveLength(1);
    await context.close();
  });

  test("retirar a capa e publicar usa a primeira fotografia", async ({ browser, baseURL }) => {
    const gallery = await seedGallery(unique("Sem capa"), editor!.id);
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const [a, b, c] = await seedPhotos(page, gallery.id, 3);
    await page.getByRole("button", { name: `Usar como capa «${a!.alt}»` }).click();
    await expect(page.getByRole("button", { name: `Usar como capa «${a!.alt}»` })).toHaveCount(0);
    await page.getByRole("button", { name: `Retirar da galeria «${a!.alt}»` }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Retirar" }).click();
    await expect(page.getByRole("button", { name: `Retirar da galeria «${a!.alt}»` })).toHaveCount(
      0,
    );
    expect(
      (await adminClient().from("galleries").select("cover_media_id").eq("id", gallery.id).single())
        .data?.cover_media_id,
    ).toBeNull();
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByText("Publicado.")).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/galerias\?guardado=publish$/);
    const { data } = await adminClient()
      .from("galleries")
      .select("status, cover_media_id")
      .eq("id", gallery.id)
      .single();
    expect(data).toEqual({ status: "published", cover_media_id: b!.mediaId });
    expect(c).toBeDefined();
    await context.close();
  });

  test("editar a legenda aparece no site", async ({ browser, baseURL }) => {
    const gallery = await seedGallery(unique("Legenda"), editor!.id, true);
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const [a] = await seedPhotos(page, gallery.id, 1);
    const caption = `Golo da vitória ${tag}`;
    const item = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("img", { name: a!.alt }) });
    await item.getByRole("button", { name: "Editar" }).click();
    await item.getByLabel("Legenda (opcional)").fill(caption);
    await item.getByRole("button", { name: "Guardar" }).click();
    // A legenda também é o nome da fotografia no painel.
    await expect(page.getByRole("img", { name: caption })).toBeVisible();
    await page.goto(`/galeria/${gallery.slug}`);
    await expect(page.getByRole("main").getByText(caption)).toBeVisible();
    await context.close();
  });

  test("juntar da biblioteca a mesma fotografia duas vezes é recusado", async ({
    browser,
    baseURL,
  }) => {
    const source = await seedGallery(unique("Origem"), editor!.id);
    const target = await seedGallery(unique("Destino"), editor!.id);
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const [a] = await seedPhotos(page, source.id, 1);
    await page.goto(`/admin/galerias/${target.id}`);
    const join = async () => {
      await page.getByRole("button", { name: "Juntar da biblioteca" }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByLabel("Pesquisar pela legenda").fill(a!.alt);
      await dialog.getByRole("button", { name: "Pesquisar" }).click();
      await dialog.getByRole("button", { name: `Juntar «${a!.alt}»` }).click();
    };
    await join();
    const grid = page.getByRole("region", { name: "Fotografias", exact: true });
    await expect(grid.getByRole("img", { name: a!.alt })).toBeVisible();
    await join();
    await expect(page.getByText("Esta fotografia já está na galeria.")).toBeVisible();
    const { data } = await adminClient()
      .from("gallery_items")
      .select("media_id")
      .eq("gallery_id", target.id);
    expect(data).toHaveLength(1);
    await context.close();
  });

  test("os dados ao lado das fotografias gravam-se, e a legenda a carregar não conta como alteração", async ({
    browser,
    baseURL,
  }) => {
    const title = unique("Dados");
    const { id } = await seedGallery(title, editor!.id);
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto(`/admin/galerias/${id}`);
    await page.getByLabel("Título", { exact: true }).fill(`${title} novo`);
    await page.getByLabel("Data (opcional)").fill("2026-12-05");
    await page.getByLabel("Descrição (opcional)").fill("Descrição nova.");
    await openMoreOptions(page);
    await page.getByLabel("Endereço").fill("Endereço inválido!");
    await page.getByRole("button", { name: "Guardar rascunho" }).click();
    await expect(page.getByLabel("Endereço")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel("Descrição (opcional)")).toHaveValue("Descrição nova.");
    await page.getByLabel("Endereço").fill(`dados-${tag}`);
    await page.getByRole("button", { name: "Guardar rascunho" }).click();
    await expect(page).toHaveURL(/guardado=save/);
    const { data } = await adminClient()
      .from("galleries")
      .select("title, taken_on, description, slug")
      .eq("id", id)
      .single();
    expect(data).toEqual({
      title: `${title} novo`,
      taken_on: "2026-12-05",
      description: "Descrição nova.",
      slug: `dados-${tag}`,
    });

    // Sair com uma legenda escrita, mas sem mexer nos dados, não pede confirmação.
    let warned = false;
    page.on("dialog", (dialog) => {
      warned = true;
      void dialog.accept();
    });
    await page.goto(`/admin/galerias/${id}`);
    await chooseFiles(page, [
      { name: "a.jpg", mimeType: "image/jpeg", buffer: await jpeg("#aa0000") },
    ]);
    await page.getByLabel("Legenda para estas fotografias").fill("Só a legenda");
    await page.goto("/admin/galerias");
    expect(warned).toBe(false);
    await context.close();
  });

  test("eliminar uma galeria sem fotografias diz que não tem fotografias", async ({
    browser,
    baseURL,
  }) => {
    const { id } = await seedGallery(unique("Vazia"), editor!.id);
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto(`/admin/galerias/${id}`);
    await openMoreOptions(page);
    await page.getByRole("button", { name: "Eliminar" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Esta galeria não tem fotografias.")).toBeVisible();
    await expect(dialog.getByText(/continuam na biblioteca/)).toHaveCount(0);
    await context.close();
  });

  test("o editor não elimina a galeria de outra pessoa (envio forçado)", async ({
    browser,
    baseURL,
  }) => {
    const { id: target } = await seedGallery(unique("Alvo"), editor2!.id);
    const { id: decoy } = await seedGallery(unique("Isco"), editor2!.id);

    const direcaoSession = await staffPage(browser, baseURL!, direcao!);
    await direcaoSession.page.goto(`/admin/galerias/${decoy}`);
    await openMoreOptions(direcaoSession.page);
    await direcaoSession.page.getByRole("button", { name: "Eliminar" }).click();
    const captured = await captureAction(
      direcaoSession.page,
      () =>
        direcaoSession.page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click(),
      (body) => body.replaceAll(decoy, target),
    );

    const editorSession = await staffPage(browser, baseURL!, editor!);
    await editorSession.page.goto(`/admin/galerias/${target}`);
    await expect(editorSession.page.getByRole("button", { name: "Eliminar" })).toHaveCount(0);
    const response = await replayAction(editorSession.context, captured);
    expect(await response.text()).toContain(DELETE_DENIED);
    const exists = async () =>
      (await adminClient().from("galleries").select("id").eq("id", target)).data?.length;
    expect(await exists()).toBe(1);

    await replayAction(direcaoSession.context, captured);
    expect(await exists()).toBe(0);
    await Promise.all([editorSession.context.close(), direcaoSession.context.close()]);
  });
});

test("a 360 px a lista e a nova galeria não têm deslocação horizontal", async ({
  browser,
  baseURL,
}) => {
  const { context, page } = await staffPage(browser, baseURL!, editor!, {
    viewport: { width: 360, height: 780 },
  });
  for (const path of ["/admin/galerias", "/admin/galerias/nova"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await hasNoHorizontalScroll(page)).toBe(true);
  }
  await context.close();
});
