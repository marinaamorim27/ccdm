import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { adminClient } from "../support/supabase";
import { captureAction, replayAction } from "./support/actions";
import {
  createStaff,
  hasNoHorizontalScroll,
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
  // As fotografias deste ficheiro têm o marcador no texto alternativo.
  const { data: media } = await admin
    .from("media")
    .select("id, storage_path, variants")
    .like("alt_text", `%${tag}%`);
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

async function seedGallery(title: string, createdBy: string) {
  const { data, error } = await adminClient()
    .from("galleries")
    .insert({ title, slug: `teste-${randomUUID().slice(0, 12)}`, created_by: createdBy })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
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
    await expect(page.getByText("Rascunho").first()).toBeVisible();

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
    const id = await seedGallery(unique("Jogo"), editor!.id);
    const alt = `Jogo de teste ${tag}`;
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto(`/admin/galerias/${id}`);
    await chooseFiles(page, [
      { name: "a.jpg", mimeType: "image/jpeg", buffer: await jpeg("#aa0000") },
      { name: "b.jpg", mimeType: "image/jpeg", buffer: await jpeg("#00aa00") },
      { name: "c.jpg", mimeType: "image/jpeg", buffer: await jpeg("#0000aa") },
    ]);
    await page.getByLabel("Texto alternativo para estas fotografias").fill(alt);
    await page.getByRole("button", { name: "Carregar 3 fotografias" }).click();
    await expect(page.getByText("3 fotografias acrescentadas.")).toBeVisible({ timeout: 30_000 });
    const grid = page.getByRole("region", { name: "Fotografias", exact: true });
    await expect(grid.getByRole("img")).toHaveCount(3);
    const { data } = await adminClient()
      .from("gallery_items")
      .select("media:media!gallery_items_media_id_fkey(alt_text)")
      .eq("gallery_id", id);
    expect(data?.map((row) => (row.media as unknown as { alt_text: string }).alt_text)).toEqual([
      alt,
      alt,
      alt,
    ]);
    expect(await hasNoHorizontalScroll(page)).toBe(true);
    await context.close();
  });

  test("um ficheiro inválido falha sozinho", async ({ browser, baseURL }) => {
    const id = await seedGallery(unique("Festa"), editor!.id);
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto(`/admin/galerias/${id}`);
    await chooseFiles(page, [
      { name: "a.jpg", mimeType: "image/jpeg", buffer: await jpeg("#aa0000") },
      { name: "notas.txt", mimeType: "text/plain", buffer: Buffer.from("isto não é uma imagem") },
      { name: "b.jpg", mimeType: "image/jpeg", buffer: await jpeg("#00aa00") },
    ]);
    await page.getByLabel("Texto alternativo para estas fotografias").fill(`Festa ${tag}`);
    await page.getByRole("button", { name: "Carregar 3 fotografias" }).click();
    await expect(page.getByText("2 acrescentadas; 1 falhou:")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("«notas.txt» não é uma imagem.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
    const grid = page.getByRole("region", { name: "Fotografias", exact: true });
    await expect(grid.getByRole("img")).toHaveCount(2);
    await context.close();
  });

  test("o editor não elimina a galeria de outra pessoa (envio forçado)", async ({
    browser,
    baseURL,
  }) => {
    const target = await seedGallery(unique("Alvo"), editor2!.id);
    const decoy = await seedGallery(unique("Isco"), editor2!.id);

    const direcaoSession = await staffPage(browser, baseURL!, direcao!);
    await direcaoSession.page.goto(`/admin/galerias/${decoy}`);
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
