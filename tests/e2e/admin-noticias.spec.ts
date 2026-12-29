import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { adminClient, supabaseUrl } from "../support/supabase";
import {
  createStaff,
  hasNoHorizontalScroll,
  openMoreOptions,
  removeStaff,
  staffPage,
  type StaffUser,
} from "./support/staff";

const SESSION_EXPIRED =
  "A sessão terminou. Abra o painel noutro separador, entre e volte a guardar.";
const DELETE_DENIED = "Só pode eliminar conteúdos que criou.";

let editorA: StaffUser | undefined;
let editorB: StaffUser | undefined;
let direcao: StaffUser | undefined;

test.beforeAll(async () => {
  [editorA, editorB, direcao] = await Promise.all([
    createStaff("editor"),
    createStaff("editor"),
    createStaff("direcao"),
  ]);
});

test.afterAll(async () => {
  const admin = adminClient();
  const ids = [editorA, editorB, direcao].filter(Boolean).map((user) => user!.id);
  if (ids.length) {
    await admin.from("news").delete().in("created_by", ids);
    const { data } = await admin
      .from("media")
      .select("storage_path, variants")
      .in("created_by", ids);
    for (const row of data ?? []) {
      const thumb = (row.variants as { thumb?: string })?.thumb;
      await admin.storage
        .from("media-private")
        .remove([row.storage_path, ...(thumb ? [thumb] : [])]);
      await admin.storage.from("media-public").remove([row.storage_path]);
    }
    await admin.from("media").delete().in("created_by", ids);
  }
  await Promise.all([removeStaff(editorA), removeStaff(editorB), removeStaff(direcao)]);
});

const uniqueTitle = (label: string) => `${label} ${randomUUID().slice(0, 8)}`;

async function newsByTitle(title: string) {
  const { data } = await adminClient()
    .from("news")
    .select("id, slug, status, published_at, cover_media_id")
    .eq("title", title)
    .order("created_at");
  return data ?? [];
}

/** Notícia criada diretamente na base de dados em nome de um membro da equipa. */
async function seedNews(author: StaffUser, title: string) {
  const { data, error } = await adminClient()
    .from("news")
    .insert({ title, slug: `teste-${randomUUID()}`, created_by: author.id, updated_by: author.id })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

async function createDraft(page: Page, title: string) {
  await page.goto("/admin/noticias/nova");
  await page.getByLabel("Título").fill(title);
  await page.getByRole("textbox", { name: "Texto" }).click();
  await page.keyboard.type("Primeiro parágrafo da notícia.");
  await page.getByRole("button", { name: "Guardar rascunho" }).click();
  await expect(page).toHaveURL(/\/admin\/noticias\?guardado=save$/);
  await expect(page.getByRole("status").filter({ hasText: "Guardado." })).toBeVisible();
}

/** Gravar volta à lista: abre outra vez a notícia a partir daí. */
async function openFromList(page: Page, title: string) {
  await page.getByRole("link", { name: title }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}

async function uploadCover(page: Page, alt: string) {
  const buffer = await sharp({
    create: { width: 1200, height: 800, channels: 3, background: "#7a1f1f" },
  })
    .jpeg()
    .toBuffer();
  await page.getByRole("button", { name: "Carregar fotografia" }).click();
  await page
    .getByLabel("Escolher ou tirar fotografia")
    .setInputFiles({ name: "capa.jpg", mimeType: "image/jpeg", buffer });
  await page.getByLabel("Legenda (opcional)").fill(alt);
  await page.getByRole("button", { name: "Carregar", exact: true }).click();
  await expect(page.getByRole("img", { name: alt })).toBeVisible();
}

async function publicPhotoStatus(mediaId: string) {
  const { data } = await adminClient()
    .from("media")
    .select("storage_path")
    .eq("id", mediaId)
    .single();
  const response = await fetch(
    `${supabaseUrl()}/storage/v1/object/public/media-public/${data!.storage_path}`,
  );
  return response.status;
}

test.describe("Notícias", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Grava dados: corre só num projeto.");
  });

  test("notícia associada a uma atividade aparece na lista e na página dessa atividade", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editorA!);
    const title = uniqueTitle("Estreia");
    const name = uniqueTitle("Grupo de dança");
    const { data: activity, error } = await adminClient()
      .from("activities")
      .insert({
        name,
        slug: `teste-${randomUUID()}`,
        category: "cultura",
        status: "published",
        published_at: new Date(Date.now() - 60_000).toISOString(),
      })
      .select("id, slug")
      .single();
    if (error) throw error;
    await page.goto("/admin/noticias/nova");
    await page.getByLabel("Título").fill(title);
    await page.getByRole("combobox", { name: "Atividade" }).selectOption({ label: name });
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Publicado." })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: title })).toContainText(name);

    await page.goto(`/atividades/${activity.slug}`);
    await page.getByRole("tab", { name: "Notícias" }).click();
    await expect(page.getByRole("tabpanel", { name: "Notícias" })).toContainText(title);
    await context.close();
    await adminClient().from("activities").delete().eq("id", activity.id);
  });

  test("editor cria rascunho, publica com fotografia e a notícia aparece em /noticias sem esperar", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editorA!);
    const title = uniqueTitle("Torneio de teste");
    await createDraft(page, title);
    await openFromList(page, title);
    await expect(page.getByRole("main").getByText("Rascunho", { exact: true })).toBeVisible();

    await uploadCover(page, `Capa de ${title}`);
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Publicado." })).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/noticias\?guardado=publish$/);
    await openFromList(page, title);
    await expect(page.getByRole("main").getByText("Publicado", { exact: true })).toBeVisible();

    const [news] = await newsByTitle(title);
    expect(news.status).toBe("published");
    expect(news.cover_media_id).toBeTruthy();
    expect(await publicPhotoStatus(news.cover_media_id!)).toBe(200);

    await page.goto("/noticias");
    await expect(page.getByRole("link", { name: title })).toBeVisible();
    await page.goto(`/noticias/${news.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText("Primeiro parágrafo da notícia.")).toBeVisible();
    await context.close();
  });

  test("depois de gravar, os formulários abrem limpos e com os dados novos", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editorA!);
    const title = uniqueTitle("Primeira de duas");
    // Pelos botões do painel, sem recarregar: o Next guarda as páginas já visitadas.
    await page.goto("/admin/noticias");
    await page.getByRole("link", { name: "Nova notícia" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Nova notícia" })).toBeVisible();
    await page.getByRole("textbox", { name: "Título" }).fill(title);
    await page.getByRole("textbox", { name: "Texto" }).click();
    await page.keyboard.type("Texto da primeira.");
    await uploadCover(page, `Capa de ${title}`);
    await page.getByRole("button", { name: "Guardar rascunho" }).click();
    await expect(page).toHaveURL(/\?guardado=save$/);

    await page.getByRole("link", { name: "Nova notícia" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Nova notícia" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Título" })).toHaveValue("");
    await expect(page.getByRole("textbox", { name: "Texto" })).toHaveText("");
    await expect(page.getByText("Sem fotografia.").filter({ visible: true })).toHaveCount(1);

    await page.getByRole("link", { name: "Voltar: Notícias" }).click();
    await openFromList(page, title);
    await page.getByRole("textbox", { name: "Título" }).fill(`${title} alterada`);
    await page.getByRole("button", { name: "Guardar rascunho" }).click();
    await expect(page).toHaveURL(/\?guardado=save$/);
    await openFromList(page, `${title} alterada`);
    await expect(page.getByRole("textbox", { name: "Título" })).toHaveValue(`${title} alterada`);
    await expect(page.getByRole("textbox", { name: "Texto" })).toHaveText("Texto da primeira.");
    await context.close();
  });

  test("duas notícias com o mesmo título ficam com endereços diferentes (-2)", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editorA!);
    const title = uniqueTitle("Assembleia geral");
    await createDraft(page, title);
    await createDraft(page, title);
    const rows = await newsByTitle(title);
    expect(rows.map((row) => row.slug)).toEqual([rows[0].slug, `${rows[0].slug}-2`]);
    await context.close();
  });

  test("retirar do site esconde a notícia em /noticias e a fotografia deixa de responder no URL público", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editorA!);
    const title = uniqueTitle("Notícia a retirar");
    await createDraft(page, title);
    await openFromList(page, title);
    await uploadCover(page, `Capa de ${title}`);
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Publicado." })).toBeVisible();
    const [published] = await newsByTitle(title);
    expect(await publicPhotoStatus(published.cover_media_id!)).toBe(200);

    await openFromList(page, title);
    await openMoreOptions(page);
    await page.getByRole("button", { name: "Retirar do site" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Retirado do site." })).toBeVisible();
    await openFromList(page, title);
    await expect(page.getByRole("main").getByText("Retirado", { exact: true })).toBeVisible();

    const [withdrawn] = await newsByTitle(title);
    expect(withdrawn.status).toBe("draft");
    expect(withdrawn.published_at).toBe(published.published_at);
    expect(await publicPhotoStatus(published.cover_media_id!)).not.toBe(200);

    await page.goto("/noticias");
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("link", { name: title })).toHaveCount(0);
    await context.close();
  });

  test("agendar para amanhã mostra 'Agendado' e a notícia não aparece no site", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editorA!);
    const title = uniqueTitle("Notícia agendada");
    await createDraft(page, title);
    await openFromList(page, title);
    const tomorrow = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);
    await openMoreOptions(page);
    await page.getByRole("button", { name: "Agendar…" }).click();
    await expect(
      page.getByText("A fotografia de capa fica pública a partir de agora."),
    ).toBeVisible();
    await page.getByLabel("Publicar no dia").fill(tomorrow);
    await page.getByLabel("Publicar à hora").fill("10:00");
    await page.getByRole("button", { name: "Agendar", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Agendado." })).toBeVisible();
    await openFromList(page, title);
    await expect(page.getByRole("main").getByText("Agendado", { exact: true })).toBeVisible();

    const [news] = await newsByTitle(title);
    expect(news.status).toBe("published");
    expect(new Date(news.published_at!).getTime()).toBeGreaterThan(Date.now());

    await page.goto("/noticias");
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("link", { name: title })).toHaveCount(0);
    await context.close();
  });

  test("agendar sem data mostra o erro junto à data e mantém o texto", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editorA!);
    await page.goto("/admin/noticias/nova");
    const title = uniqueTitle("Sem data");
    await page.getByLabel("Título").fill(title);
    await openMoreOptions(page);
    await page.getByRole("button", { name: "Agendar…" }).click();
    await page.getByRole("button", { name: "Agendar", exact: true }).click();
    await expect(page.getByText("Escolha a data e a hora.")).toBeVisible();
    await expect(page.getByLabel("Publicar no dia")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel("Título")).toHaveValue(title);
    expect(await newsByTitle(title)).toHaveLength(0);
    await context.close();
  });

  test("editor B não vê 'Eliminar' na notícia do editor A; pedido direto à ação devolve a mensagem de recusa", async ({
    browser,
    baseURL,
  }) => {
    const ofA = await seedNews(editorA!, uniqueTitle("Notícia do editor A"));
    const ofB = await seedNews(editorB!, uniqueTitle("Notícia do editor B"));
    const { context, page } = await staffPage(browser, baseURL!, editorB!);

    await page.goto(`/admin/noticias/${ofA}`);
    await expect(page.getByRole("textbox", { name: "Título" })).toBeVisible();
    await openMoreOptions(page);
    await expect(page.getByRole("button", { name: "Agendar…" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Eliminar" })).toHaveCount(0);

    // O formulário de eliminação da própria notícia, apontado à notícia do editor A.
    await page.goto(`/admin/noticias/${ofB}`);
    await openMoreOptions(page);
    await page.getByRole("button", { name: "Eliminar" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.locator('input[name="id"]').evaluate((input, id) => {
      (input as HTMLInputElement).value = id;
    }, ofA);
    await dialog.getByRole("button", { name: "Eliminar" }).click();
    await expect(dialog.getByRole("alert")).toHaveText(DELETE_DENIED);

    const { data } = await adminClient().from("news").select("id").eq("id", ofA);
    expect(data).toHaveLength(1);
    await context.close();
  });

  test("a direção elimina a notícia do editor A após confirmar", async ({ browser, baseURL }) => {
    const title = uniqueTitle("Notícia a eliminar");
    const id = await seedNews(editorA!, title);
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/noticias/${id}`);
    await openMoreOptions(page);
    await page.getByRole("button", { name: "Eliminar" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(`Eliminar «${title}»?`);
    await dialog.getByRole("button", { name: "Eliminar" }).click();
    await expect(page).toHaveURL(/\/admin\/noticias\?eliminada=1$/);
    await expect(page.getByRole("status")).toContainText("Notícia eliminada");
    const { data } = await adminClient().from("news").select("id").eq("id", id);
    expect(data).toHaveLength(0);
    await context.close();
  });

  test("sessão expirada: limpar cookies, guardar → mensagem de sessão e o título continua no campo", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editorA!);
    await page.goto("/admin/noticias/nova");
    const title = uniqueTitle("Escrito antes de a sessão acabar");
    await page.getByLabel("Título").fill(title);
    await context.clearCookies();
    await page.getByRole("button", { name: "Guardar rascunho" }).click();
    await expect(page.getByRole("alert").filter({ hasText: SESSION_EXPIRED })).toBeVisible();
    await expect(page.getByLabel("Título")).toHaveValue(title);
    expect(await newsByTitle(title)).toHaveLength(0);
    await context.close();
  });

  test("a lista filtra por estado e pesquisa pelo título", async ({ browser, baseURL }) => {
    const title = uniqueTitle("Filtro de lista");
    await seedNews(editorA!, title);
    const { context, page } = await staffPage(browser, baseURL!, editorA!);
    await page.goto("/admin/noticias");
    await page.getByLabel("Pesquisar pelo título").fill(title);
    await page.getByLabel("Estado").selectOption("rascunho");
    await page.getByRole("button", { name: "Filtrar" }).click();
    await expect(page.getByRole("link", { name: title })).toBeVisible();
    await page.getByLabel("Estado").selectOption("publicado");
    await page.getByRole("button", { name: "Filtrar" }).click();
    await expect(page.getByText("Nenhuma notícia encontrada.")).toBeVisible();
    await context.close();
  });
});

test("telemóvel 360 px: formulário sem deslocação horizontal e botões de publicação visíveis", async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== "telemovel", "Só no telemóvel.");
  const { context, page } = await staffPage(browser, baseURL!, editorA!, {
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  });
  await page.goto("/admin/noticias/nova");
  await expect(page.getByRole("heading", { level: 1, name: "Nova notícia" })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await expect(page.getByRole("button", { name: "Publicar" })).toBeInViewport();
  await page.goto("/admin/noticias");
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});
