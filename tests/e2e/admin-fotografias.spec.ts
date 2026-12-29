import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { adminClient } from "../support/supabase";
import {
  createStaff,
  hasNoHorizontalScroll,
  openMoreOptions,
  removeStaff,
  staffPage,
  type StaffUser,
} from "./support/staff";

let editor: StaffUser | undefined;
const createdNews: string[] = [];

test.beforeAll(async () => {
  editor = await createStaff("editor");
});
test.afterAll(async () => {
  const admin = adminClient();
  if (createdNews.length) await admin.from("news").delete().in("id", createdNews);
  if (editor) {
    const { data } = await admin
      .from("media")
      .select("id, storage_path, variants")
      .eq("created_by", editor.id);
    for (const row of data ?? []) {
      const thumb = (row.variants as { thumb?: string })?.thumb;
      await admin.storage
        .from("media-private")
        .remove([row.storage_path, ...(thumb ? [thumb] : [])]);
      await admin.storage.from("media-public").remove([row.storage_path]);
    }
    await admin.from("media").delete().eq("created_by", editor.id);
  }
  await removeStaff(editor);
});

async function jpeg() {
  return sharp({ create: { width: 1600, height: 1000, channels: 3, background: "#1d6b3a" } })
    .jpeg()
    .withExif({
      IFD0: { Make: "Camara de teste" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "41/1 20/1 0/1" },
    })
    .toBuffer();
}

async function uploadPhoto(page: Page, alt: string) {
  await page.goto("/admin/fotografias");
  await page
    .getByLabel("Escolher ou tirar fotografia")
    .setInputFiles({ name: "jogo.jpg", mimeType: "image/jpeg", buffer: await jpeg() });
  await page.getByLabel("Legenda (opcional)").fill(alt);
  await page.getByRole("button", { name: "Carregar" }).click();
  await expect(page.getByRole("status")).toContainText("Fotografia carregada");
  await expect(page.getByRole("link", { name: alt })).toBeVisible();
}

async function mediaIdByAlt(alt: string) {
  const { data } = await adminClient().from("media").select("id").eq("caption", alt).single();
  return data!.id as string;
}

test.describe("Fotografias", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Grava dados: corre só num projeto.");
  });

  test("o editor carrega uma fotografia com legenda e vê-a na biblioteca", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const alt = `Equipa a festejar ${randomUUID().slice(0, 8)}`;
    await uploadPhoto(page, alt);
    const { data } = await adminClient()
      .from("media")
      .select("bucket, mime_type, is_public")
      .eq("caption", alt)
      .single();
    expect(data).toMatchObject({
      bucket: "media-private",
      mime_type: "image/webp",
      is_public: false,
    });
    await context.close();
  });

  test("sem legenda, a fotografia grava, serve de capa e aparece no site", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto("/admin/noticias/nova");
    const title = `Notícia sem texto na foto ${randomUUID().slice(0, 8)}`;
    await page.getByLabel("Título").fill(title);
    await page.getByRole("button", { name: "Carregar fotografia" }).click();
    await page
      .getByLabel("Escolher ou tirar fotografia")
      .setInputFiles({ name: "jogo.jpg", mimeType: "image/jpeg", buffer: await jpeg() });
    await expect(page.getByLabel("Legenda (opcional)")).toBeVisible();
    await page.getByRole("button", { name: "Carregar", exact: true }).click();
    await expect(page.getByRole("img", { name: "Fotografia sem legenda" })).toBeVisible();
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page).toHaveURL(/\/admin\/noticias\?guardado=publish$/);

    const { data: news } = await adminClient()
      .from("news")
      .select("id, slug, cover_media_id")
      .eq("title", title)
      .single();
    await page.goto(`/noticias/${news!.slug}`);
    const image = page.locator("main header img");
    await expect(image).toHaveAttribute("alt", "");
    await expect
      .poll(() => image.evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);

    // A biblioteca continua a abrir a fotografia, e gravar sem texto é aceite.
    await page.goto(`/admin/fotografias/${news!.cover_media_id}`);
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page).toHaveURL(/\/admin\/fotografias\?guardado=save$/);
    await adminClient().from("news").delete().eq("id", news!.id);
    await context.close();
  });

  test("editar a legenda guarda e volta à biblioteca", async ({ browser, baseURL }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const alt = `Treino ${randomUUID().slice(0, 8)}`;
    await uploadPhoto(page, alt);
    await page.getByRole("link", { name: alt }).click();
    await page.getByLabel("Legenda (opcional)").fill(`${alt} ao fim da tarde`);
    await expect(page.getByLabel(/Crédito|Texto alternativo/)).toHaveCount(0);
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText("Guardado.", { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/fotografias\?guardado=save$/);
    const { data } = await adminClient()
      .from("media")
      .select("caption")
      .eq("caption", `${alt} ao fim da tarde`);
    expect(data).toHaveLength(1);
    // A pesquisa aceita vírgulas, aspas e parênteses.
    await page.goto(`/admin/fotografias?q=${encodeURIComponent(`${alt} ao fim`)}`);
    await expect(page.getByRole("link", { name: alt })).toHaveCount(1);
    await page.goto(`/admin/fotografias?q=${encodeURIComponent('a, b) "c" %')}`);
    await expect(page.getByRole("heading", { level: 1, name: "Fotografias" })).toBeVisible();
    await expect(page.getByRole("link", { name: alt })).toHaveCount(0);
    await context.close();
  });

  test("eliminar uma fotografia em uso é recusado com a lista de onde está usada", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const alt = `Capa ${randomUUID().slice(0, 8)}`;
    await uploadPhoto(page, alt);
    const mediaId = await mediaIdByAlt(alt);
    const title = `Notícia com capa ${randomUUID().slice(0, 8)}`;
    const { data: news } = await adminClient()
      .from("news")
      .insert({ slug: `capa-${randomUUID()}`, title, cover_media_id: mediaId })
      .select("id")
      .single();
    createdNews.push(news!.id);
    await page.goto(`/admin/fotografias/${mediaId}`);
    await expect(page.getByRole("link", { name: `Notícia: ${title}` })).toBeVisible();
    await openMoreOptions(page);
    await page.getByRole("button", { name: "Eliminar" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
    await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
      `Esta fotografia está a ser usada em: Notícia: ${title}`,
    );
    expect(await mediaIdByAlt(alt)).toBe(mediaId);
    await context.close();
  });

  test("eliminar uma fotografia sem uso remove-a da biblioteca", async ({ browser, baseURL }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const alt = `Para eliminar ${randomUUID().slice(0, 8)}`;
    await uploadPhoto(page, alt);
    await page.getByRole("link", { name: alt }).click();
    await openMoreOptions(page);
    await page.getByRole("button", { name: "Eliminar" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
    await expect(page).toHaveURL(/\/admin\/fotografias\?eliminada=1$/);
    await expect(page.getByRole("status")).toContainText("Fotografia eliminada");
    await expect(page.getByRole("link", { name: alt })).toHaveCount(0);
    const { count } = await adminClient()
      .from("media")
      .select("id", { count: "exact", head: true })
      .eq("caption", alt);
    expect(count).toBe(0);
    await context.close();
  });
});

test("no telemóvel (360 px) a biblioteca e o carregador não têm deslocação horizontal", async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== "telemovel", "Só no telemóvel.");
  const { context, page } = await staffPage(browser, baseURL!, editor!, {
    viewport: { width: 360, height: 780 },
    isMobile: true,
    hasTouch: true,
  });
  await page.goto("/admin/fotografias");
  await expect(page.getByRole("heading", { level: 1, name: "Fotografias" })).toBeVisible();
  await page
    .getByLabel("Escolher ou tirar fotografia")
    .setInputFiles({ name: "jogo.jpg", mimeType: "image/jpeg", buffer: await jpeg() });
  await expect(page.getByLabel("Legenda (opcional)")).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});
