import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { adminClient, supabaseUrl } from "../support/supabase";
import { createStaff, removeStaff, staffPage, type StaffUser } from "./support/staff";

/**
 * Pré-visualização de rascunhos na página pública real. Só com sessão da
 * equipa; as fotografias privadas aparecem por ligações assinadas.
 */
const TAG = randomUUID().slice(0, 8);
const BANNER = "Pré-visualização. Esta página mostra o rascunho e pode ainda não estar publicada.";
let editor: StaffUser | undefined;
let newsId = "";
const slug = `rascunho-${TAG}`;
const title = `Rascunho para pré-visualizar ${TAG}`;
let coverPath = "";

async function jpeg() {
  return sharp({ create: { width: 1200, height: 800, channels: 3, background: "#7a1d1d" } })
    .jpeg()
    .toBuffer();
}

async function uploadPhoto(page: Page, alt: string) {
  await page.goto("/admin/fotografias");
  await page
    .getByLabel("Escolher ou tirar fotografia")
    .setInputFiles({ name: "capa.jpg", mimeType: "image/jpeg", buffer: await jpeg() });
  await page.getByLabel("Texto alternativo", { exact: true }).fill(alt);
  await page.getByRole("button", { name: "Carregar" }).click();
  await expect(page.getByRole("status")).toContainText("Fotografia carregada");
}

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Grava dados: corre só num projeto.");
});

test.beforeAll(async ({ browser, baseURL }, testInfo) => {
  if (testInfo.project.name !== "desktop") return;
  editor = await createStaff("editor");
  const { context, page } = await staffPage(browser, baseURL!, editor);
  const alt = `Capa privada ${TAG}`;
  await uploadPhoto(page, alt);
  await context.close();
  const admin = adminClient();
  const { data: media } = await admin
    .from("media")
    .select("id, storage_path, bucket")
    .eq("alt_text", alt)
    .single();
  expect(media!.bucket).toBe("media-private");
  coverPath = media!.storage_path;
  const { data: news, error } = await admin
    .from("news")
    .insert({
      slug,
      title,
      excerpt: "Resumo do rascunho.",
      cover_media_id: media!.id,
      created_by: editor.id,
      updated_by: editor.id,
    })
    .select("id")
    .single();
  if (error) throw error;
  newsId = news!.id;
});

test.afterAll(async () => {
  const admin = adminClient();
  if (newsId) await admin.from("news").delete().eq("id", newsId);
  await admin.from("pages").delete().eq("key", "instalacoes").eq("title", `Instalações ${TAG}`);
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
      await admin.from("media").delete().eq("id", row.id);
    }
  }
  await removeStaff(editor);
});

const notFoundHeading = (page: Page) =>
  expect(page.getByRole("heading", { level: 1 })).toContainText(/não encontrada/i);

test("a equipa vê o rascunho na página pública, com a fotografia privada, e pode sair", async ({
  browser,
  baseURL,
  request,
}) => {
  const { context, page } = await staffPage(browser, baseURL!, editor!);
  await page.goto(`/api/pre-visualizar?tipo=noticia&id=${newsId}`);
  await expect(page).toHaveURL(new RegExp(`/noticias/${slug}$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page.getByText(BANNER)).toBeVisible();
  // O separador mostra o título do rascunho, não "Página não encontrada".
  await expect(page).toHaveTitle(new RegExp(title));

  const image = page.getByRole("img", { name: `Capa privada ${TAG}` });
  await expect(image).toBeVisible();
  expect(await image.getAttribute("src")).toContain("token=");
  await expect
    .poll(() => image.evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  // A fotografia continua fora do bucket público.
  const publicUrl = `${supabaseUrl()}/storage/v1/object/public/media-public/${coverPath}`;
  expect((await request.get(publicUrl)).ok()).toBe(false);

  await page.getByRole("button", { name: "Sair da pré-visualização" }).click();
  await notFoundHeading(page);
  await expect(page.getByText(BANNER)).toHaveCount(0);
  await context.close();
});

test("sem sessão da equipa, a ligação leva à entrada do painel e o rascunho não aparece", async ({
  page,
}) => {
  await page.goto(`/api/pre-visualizar?tipo=noticia&id=${newsId}`);
  await expect(page).toHaveURL(/\/admin\/entrar/);
  await page.goto(`/noticias/${slug}`);
  await notFoundHeading(page);
});

test("depois de sair do painel, o cookie de pré-visualização já não mostra o rascunho", async ({
  browser,
  baseURL,
}) => {
  const { context, page } = await staffPage(browser, baseURL!, editor!);
  await page.goto(`/api/pre-visualizar?tipo=noticia&id=${newsId}`);
  await expect(page.getByText(BANNER)).toBeVisible();
  const bypass = (await context.cookies()).filter((c) => c.name === "__prerender_bypass");
  expect(bypass).toHaveLength(1);
  await context.clearCookies();
  await context.addCookies(bypass);
  await page.goto(`/noticias/${slug}`);
  await notFoundHeading(page);
  await expect(page.getByText(BANNER)).toHaveCount(0);
  await context.close();
});

test("o separador mostra o título do evento e da galeria em rascunho", async ({
  browser,
  baseURL,
}) => {
  const admin = adminClient();
  const suffix = randomUUID().slice(0, 8);
  const { data: event, error: eventError } = await admin
    .from("events")
    .insert({
      slug: `evento-rascunho-${suffix}`,
      title: `Evento em rascunho ${TAG}`,
      starts_at: new Date(Date.now() + 86_400_000).toISOString(),
      created_by: editor!.id,
    })
    .select("id")
    .single();
  if (eventError) throw eventError;
  const { data: gallery, error: galleryError } = await admin
    .from("galleries")
    .insert({
      slug: `galeria-rascunho-${suffix}`,
      title: `Galeria em rascunho ${TAG}`,
      created_by: editor!.id,
    })
    .select("id")
    .single();
  if (galleryError) throw galleryError;
  try {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto(`/api/pre-visualizar?tipo=evento&id=${event!.id}`);
    await expect(page.getByText(BANNER)).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(`Evento em rascunho ${TAG}`));
    await page.goto(`/api/pre-visualizar?tipo=galeria&id=${gallery!.id}`);
    await expect(page.getByText(BANNER)).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(`Galeria em rascunho ${TAG}`));
    await context.close();
  } finally {
    await admin.from("events").delete().eq("id", event!.id);
    await admin.from("galleries").delete().eq("id", gallery!.id);
  }
});

test("um tipo inválido não abre nada", async ({ browser, baseURL }) => {
  const { context, page } = await staffPage(browser, baseURL!, editor!);
  const response = await page.goto(`/api/pre-visualizar?tipo=atividade&id=${newsId}`);
  expect(response!.status()).toBe(404);
  const missing = await page.goto(`/api/pre-visualizar?tipo=noticia&id=${randomUUID()}`);
  expect(missing!.status()).toBe(404);
  await context.close();
});

test("o formulário da notícia tem a ligação Pré-visualizar, que abre noutra aba", async ({
  browser,
  baseURL,
}) => {
  const { context, page } = await staffPage(browser, baseURL!, editor!);
  await page.goto(`/admin/noticias/${newsId}`);
  const link = page.getByRole("link", { name: /Pré-visualizar/ });
  await expect(link).toHaveAttribute("href", `/api/pre-visualizar?tipo=noticia&id=${newsId}`);
  await expect(link).toHaveAttribute("target", "_blank");
  await context.close();
});

test("uma página fixa em rascunho pré-visualiza-se em /sobre", async ({ browser, baseURL }) => {
  const admin = adminClient();
  const existing = await admin.from("pages").select("id").eq("key", "instalacoes").maybeSingle();
  test.skip(Boolean(existing.data), "A página 'instalacoes' já existe nesta base de dados.");
  const text = `Texto das instalações em rascunho ${TAG}`;
  const { error } = await admin.from("pages").insert({
    key: "instalacoes",
    title: `Instalações ${TAG}`,
    body: {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text }] }],
    },
  });
  if (error) throw error;
  const { context, page } = await staffPage(browser, baseURL!, editor!);
  await page.goto("/api/pre-visualizar?tipo=pagina&id=instalacoes");
  await expect(page).toHaveURL(/\/sobre$/);
  await expect(page.getByText(text)).toBeVisible();
  await expect(page.getByText(BANNER)).toBeVisible();
  await context.close();
  // Sem pré-visualização, o texto do rascunho não aparece.
  const visitor = await browser.newPage();
  await visitor.goto("/sobre");
  await expect(visitor.getByText(text)).toHaveCount(0);
  await visitor.close();
});
