import { randomUUID } from "node:crypto";
import { expect, test, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import { adminClient, supabaseUrl } from "../support/supabase";
import { captureAction, replayAction } from "./support/actions";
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
let direcao: StaffUser | undefined;
const tag = randomUUID().slice(0, 8);
const unique = (label: string) => `${label} ${tag}-${randomUUID().slice(0, 4)}`;

test.beforeAll(async () => {
  [editor, direcao] = await Promise.all([createStaff("editor"), createStaff("direcao")]);
});

test.afterAll(async () => {
  const admin = adminClient();
  await admin.from("activities").delete().like("name", `%${tag}%`);
  await admin.from("people").delete().like("name", `%${tag}%`);
  await Promise.all([removeStaff(editor), removeStaff(direcao)]);
});

async function seedActivity() {
  const { data, error } = await adminClient()
    .from("activities")
    .insert({
      name: unique("Andebol"),
      slug: `teste-${randomUUID().slice(0, 12)}`,
      category: "desporto",
      operating_status: "ativa",
      status: "published",
      published_at: new Date(Date.now() - 60_000).toISOString(),
    })
    .select("id, slug")
    .single();
  if (error) throw error;
  return data;
}

async function seedPerson(name: string) {
  const { data, error } = await adminClient()
    .from("people")
    .insert({ name, is_public: true })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

async function seedSchedule(activityId: string, createdBy: string) {
  const { data, error } = await adminClient()
    .from("schedules")
    .insert({
      activity_id: activityId,
      weekday: 4,
      start_time: "19:00",
      end_time: "20:00",
      created_by: createdBy,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

async function seedPublishedSchedule(activityId: string) {
  const { error } = await adminClient()
    .from("schedules")
    .insert({
      activity_id: activityId,
      weekday: 3,
      start_time: "19:00",
      end_time: "20:00",
      status: "published",
      published_at: new Date(Date.now() - 60_000).toISOString(),
    });
  if (error) throw error;
}

/** O aviso de que ficou guardado, fixo no fundo do ecrã. */
const savedSign = (page: Page) => page.locator("[data-aviso]");

const section = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

/** Separador do painel onde está cada parte, e o botão de acrescentar. */
const PARTS: Record<string, { tab: RegExp; add: string }> = {
  "Dados da equipa": { tab: /^Equipa e jogadores/, add: "+ Equipa" },
  Jogadores: { tab: /^Equipa e jogadores/, add: "+ Jogador" },
  Horários: { tab: /^Horários/, add: "+ Horário" },
  Responsáveis: { tab: /^Responsáveis/, add: "+ Responsável" },
  "Separadores da página": { tab: /^Página no site/, add: "+ Separador" },
};

async function openPart(page: Page, name: string) {
  await page.getByRole("tab", { name: PARTS[name].tab }).click();
  const region = section(page, name);
  await expect(region).toBeVisible();
  return region;
}

/** Uma secção com conteúdo próprio (livros, pessoas…) tem o seu separador no painel. */
async function openOwn(page: Page, title: string) {
  await page.getByRole("tab", { name: title }).click();
  const region = section(page, title.replace(/ \(\d+\)$/, ""));
  await expect(region).toBeVisible();
  return region;
}

async function openAdd(page: Page, name: string) {
  const region = await openPart(page, name);
  await region.getByRole("button", { name: PARTS[name].add, exact: true }).click();
  return region;
}

test.describe("página da atividade", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  });

  test("a direção acrescenta equipa, horário publicado e responsável, e tudo aparece no site", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    const person = unique("Treinadora");
    await seedPerson(person);
    const team = unique("Seniores");
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/atividades/${activity.id}`);

    let region = await openAdd(page, "Dados da equipa");
    await region.getByLabel("Nome da equipa").fill(team);
    await region.getByRole("button", { name: "Acrescentar equipa" }).click();
    await expect(savedSign(page)).toHaveText("Equipa acrescentada.");

    region = await openAdd(page, "Horários");
    await region.getByLabel("Dia da semana").selectOption({ label: "Terça-feira" });
    await region.getByLabel("Início").fill("18:30");
    await region.getByLabel("Fim").fill("20:00");
    await region.getByLabel("Equipa (opcional)").selectOption({ label: team });
    await region.getByRole("button", { name: "Publicar" }).click();
    await expect(savedSign(page)).toHaveText("Horário acrescentado.");

    region = await openAdd(page, "Responsáveis");
    await region.getByLabel("Pessoa").selectOption({ label: person });
    await region.getByLabel("Função").fill("Treinadora principal");
    await region.getByRole("button", { name: "Acrescentar responsável" }).click();
    await expect(savedSign(page)).toHaveText("Responsável acrescentado.");

    const site = await context.newPage();
    await site.goto(`/atividades/${activity.slug}`);
    await site.getByRole("tab", { name: "Horários" }).click();
    const horarios = site.getByRole("tabpanel", { name: "Horários" });
    await expect(horarios.getByText("Terça-feira")).toBeVisible();
    await expect(horarios.getByText("18:30–20:00")).toBeVisible();
    await expect(horarios.getByText(team)).toBeVisible();
    await site.getByRole("tab", { name: "Equipa" }).click();
    await expect(site.getByRole("tabpanel", { name: "Equipa" }).getByText(team)).toBeVisible();
    await site.getByRole("tab", { name: "Responsáveis" }).click();
    await expect(site.getByText(person)).toBeVisible();
    await context.close();
  });

  test("a direção cria o separador dos livros e tira o dos horários", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    await seedPublishedSchedule(activity.id);
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/atividades/${activity.id}`);

    const region = await openAdd(page, "Separadores da página");
    await region.getByLabel("O que mostrar").selectOption({ label: "Livros lidos, com nota" });
    await region.getByLabel("Nome do separador").first().fill("Livros");
    await region.getByRole("button", { name: "Acrescentar separador" }).click();
    await expect(savedSign(page)).toHaveText("Separador acrescentado.");

    // O separador novo aparece ao lado dos outros e abre logo.
    await expect(page.getByRole("tab", { name: "Livros (0)" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    const row = section(page, "Livros");
    const addBook = async (values: { title: string; rating?: string; next?: boolean }) => {
      // A caixa fecha-se depois de cada livro; o separador continua aberto.
      await row.getByRole("button", { name: "+ Livro" }).click();
      const form = row.locator("form").filter({ hasText: "Acrescentar livro" });
      await form.getByLabel("Título do livro").fill(values.title);
      if (values.rating) await form.getByLabel("Nota do grupo").fill(values.rating);
      if (values.next) await form.getByLabel("É o próximo livro").check();
      await form.getByRole("button", { name: "Acrescentar livro" }).click();
      await expect(savedSign(page)).toHaveText("Livro acrescentado.");
      await expect(row.getByText(values.title, { exact: true })).toBeVisible();
    };
    await addBook({ title: "Livro lido", rating: "7,5" });
    await addBook({ title: "Livro mais recente" });
    await addBook({ title: "Livro seguinte", next: true });
    // O último a ser acrescentado fica no topo, sem ser preciso carregar em "Subir".
    const listed = row.getByRole("button", { name: /^Subir «Livro / });
    await expect(listed).toHaveCount(3);
    expect(
      await listed.evaluateAll((all) => all.map((button) => button.getAttribute("aria-label"))),
    ).toEqual(["Subir «Livro seguinte»", "Subir «Livro mais recente»", "Subir «Livro lido»"]);

    await expect(page.getByRole("tab", { name: "Livros (3)" })).toBeVisible();

    await openPart(page, "Separadores da página");
    const schedules = region
      .getByRole("listitem")
      .filter({ has: page.getByRole("button", { name: "Subir «Horários»" }) });
    await schedules.getByRole("button", { name: "Editar" }).click();
    await schedules.getByLabel("Mostrar no site").uncheck();
    await schedules.getByRole("button", { name: "Guardar separador" }).click();
    await expect(schedules.getByText("(não aparece no site)")).toBeVisible();

    const site = await context.newPage();
    await site.goto(`/atividades/${activity.slug}`);
    await expect(site.getByRole("tab")).toHaveText(["Sobre", "Livros"]);
    await site.getByRole("tab", { name: "Livros" }).click();
    const books = site.getByRole("tabpanel", { name: "Livros" }).getByRole("listitem");
    await expect(books).toHaveCount(3);
    await expect(books.nth(1)).toContainText("Livro mais recente");
    await expect(books.first()).toContainText("Próximo livro");
    await expect(books.first()).toContainText("Livro seguinte");
    await expect(books.last()).toContainText("7,5/10");

    // Da lista dos separadores chega-se ao dos livros; ao eliminá-lo, volta-se à lista.
    await region.getByRole("link", { name: "Abrir «Livros»" }).click();
    await expect(row).toBeVisible();
    const panel = page.getByRole("tabpanel", { name: /^Livros/ });
    await panel
      .getByText("Opções do separador")
      .locator("xpath=ancestor::div[2]")
      .getByRole("button", { name: "Editar" })
      .click();
    await panel.getByRole("button", { name: "Eliminar", exact: true }).last().click();
    await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
    await expect(page.getByRole("tab", { name: /^Livros/ })).toHaveCount(0);
    await expect(page.getByRole("tab", { name: "Página no site" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await context.close();
  });

  test("ao eliminar uma página da atividade, o separador dela sai do painel e volta com o conteúdo", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    await seedPublishedSchedule(activity.id);
    const { error } = await adminClient()
      .from("teams")
      .insert({ activity_id: activity.id, name: `Seniores ${tag}` });
    if (error) throw error;
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/atividades/${activity.id}`);
    const region = await openPart(page, "Separadores da página");
    await expect(section(page, "Dados da equipa")).toHaveCount(0);
    const remove = async (title: string, tab: RegExp) => {
      const row = region
        .getByRole("listitem")
        .filter({ has: page.getByRole("button", { name: `Subir «${title}»` }) });
      await row.getByRole("button", { name: "Editar" }).click();
      await row.getByRole("button", { name: "Eliminar", exact: true }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
      await expect(page.getByRole("tab", { name: tab })).toHaveCount(0);
    };
    await remove("Horários", /^Horários/);
    await remove("Responsáveis", /^Responsáveis/);
    await remove("Equipa", /^Equipa e jogadores/);
    await expect(page.getByRole("tab")).toHaveText(["Informação", "Página no site"]);
    // A equipa que os resultados usam continua a poder ser alterada.
    await expect(
      section(page, "Dados da equipa").getByText(`Seniores ${tag}`, { exact: true }),
    ).toBeVisible();

    await region.getByRole("button", { name: "+ Separador" }).click();
    await region.getByLabel("O que mostrar").selectOption({ label: "Horários" });
    await region.getByLabel("Nome do separador").first().fill("Horários");
    await region.getByRole("button", { name: "Acrescentar separador" }).click();
    await expect(page.getByRole("tab", { name: "Horários (1)" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(section(page, "Horários").getByRole("listitem")).toHaveCount(1);
    await context.close();
  });

  test("a direção escreve o lugar na classificação e ele aparece no site", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/atividades/${activity.id}`);
    const region = await openAdd(page, "Separadores da página");
    await region
      .getByLabel("O que mostrar")
      .selectOption({ label: "O nosso lugar na classificação" });
    await region.getByLabel("Nome do separador").first().fill("Classificação");
    await region.getByRole("button", { name: "Acrescentar separador" }).click();

    const row = section(page, "Classificação");
    await row.getByLabel("Lugar").fill("sétimo");
    await row.getByRole("button", { name: "Guardar separador" }).click();
    await expect(row.getByText("Escreva só o número do lugar, por exemplo 7.")).toBeVisible();
    await row.getByLabel("Lugar").fill("7");
    await row.getByLabel("Pontos").fill("29");
    await row.getByLabel("Ligação para a tabela completa").fill("https://exemplo.pt/tabela");
    await row.getByRole("button", { name: "Guardar separador" }).click();
    await expect(savedSign(page)).toHaveText("Guardado com sucesso.");

    const site = await context.newPage();
    await site.goto(`/atividades/${activity.slug}`);
    await site.getByRole("tab", { name: "Classificação" }).click();
    const panel = site.getByRole("tabpanel", { name: "Classificação" });
    await expect(panel).toContainText("7.º");
    await expect(panel).toContainText("29");
    await expect(panel.getByRole("link", { name: "Ver a classificação completa" })).toHaveAttribute(
      "href",
      "https://exemplo.pt/tabela",
    );
    await context.close();
  });

  test("os jogadores aparecem no separador da equipa, só com autorização", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    const { error } = await adminClient()
      .from("teams")
      .insert({ activity_id: activity.id, name: `Seniores ${tag}`, season: "2026/2027" });
    if (error) throw error;
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/atividades/${activity.id}`);
    const row = await openPart(page, "Jogadores");
    const form = row.locator("form").filter({ hasText: "Acrescentar jogador" });
    for (const [name, authorised] of [
      ["Jogador com autorização", true],
      ["Jogador por autorizar", false],
    ] as const) {
      await row.getByRole("button", { name: "+ Jogador" }).click();
      await form.getByLabel("Nome do jogador").fill(name);
      await form.getByLabel("Posição").fill("Médio");
      if (authorised) await form.getByLabel("Autorizou aparecer no site").check();
      await form.getByRole("button", { name: "Acrescentar jogador" }).click();
      await expect(row.getByText(name, { exact: true })).toBeVisible();
    }

    const site = await context.newPage();
    await site.goto(`/atividades/${activity.slug}`);
    await expect(site.getByRole("tab")).toHaveText(["Sobre", "Equipa"]);
    await site.getByRole("tab", { name: "Equipa" }).click();
    const panel = site.getByRole("tabpanel", { name: "Equipa" });
    await expect(panel).toContainText(`Seniores ${tag}`);
    await expect(panel).toContainText("Jogador com autorização");
    expect(await site.content()).not.toContain("Jogador por autorizar");
    await context.close();
  });

  test("a fotografia de um jogador só é pública enquanto houver autorização", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    const alt = `Retrato ${tag}`;
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/atividades/${activity.id}`);
    const row = await openPart(page, "Jogadores");
    await row.getByRole("button", { name: "+ Jogador" }).click();
    const form = row.locator("form").filter({ hasText: "Acrescentar jogador" });
    await form.getByLabel("Nome do jogador").fill("Jogador com fotografia");
    await form.getByLabel("Autorizou aparecer no site").check();
    await form.getByRole("button", { name: "Carregar fotografia" }).click();
    const buffer = await sharp({
      create: { width: 900, height: 1200, channels: 3, background: "#7a1f1f" },
    })
      .jpeg()
      .toBuffer();
    await form
      .getByLabel("Escolher ou tirar fotografia")
      .setInputFiles({ name: "retrato.jpg", mimeType: "image/jpeg", buffer });
    await form.getByLabel("Legenda (opcional)").fill(alt);
    await form.getByRole("button", { name: "Carregar", exact: true }).click();
    await expect(form.getByRole("img", { name: alt })).toBeVisible();
    await form.getByRole("button", { name: "Acrescentar jogador" }).click();
    await expect(row.getByText("Jogador com fotografia", { exact: true })).toBeVisible();
    // Na lista do painel vê-se logo quem já tem fotografia.
    const listed = row.getByRole("listitem").filter({ hasText: "Jogador com fotografia" });
    await expect(listed.getByTitle("Com fotografia").locator("img")).toBeVisible();

    const media = async () => {
      const { data } = await adminClient()
        .from("media")
        .select("id, is_public, storage_path, variants")
        .eq("caption", alt)
        .single();
      return data!;
    };
    const { id, storage_path, variants } = await media();
    const file = `${supabaseUrl()}/storage/v1/object/public/media-public/${storage_path}`;
    expect((await fetch(file)).status).toBe(200);

    const site = await context.newPage();
    await site.goto(`/atividades/${activity.slug}`);
    await site.getByRole("tab", { name: "Equipa" }).click();
    const photo = site.getByRole("tabpanel", { name: "Equipa" }).locator("img");
    await expect(photo).toBeVisible();
    const box = (await photo.boundingBox())!;
    expect(Math.round(box.width)).toBe(Math.round(box.height));

    // Sem autorização, a fotografia deixa de estar acessível.
    const item = row.getByRole("listitem").filter({ hasText: "Jogador com fotografia" });
    await item.getByRole("button", { name: "Editar" }).click();
    await item.getByLabel("Autorizou aparecer no site").uncheck();
    await item.getByRole("button", { name: "Guardar alterações" }).click();
    await expect(savedSign(page)).toHaveText("Guardado com sucesso.");
    expect((await media()).is_public).toBe(false);
    expect((await fetch(file)).status).not.toBe(200);
    await context.close();
    await adminClient().from("media").delete().eq("id", id);
    const { thumb } = variants as { thumb: string };
    await adminClient().storage.from("media-private").remove([storage_path, thumb]);
  });

  test("uma pessoa sem autorização fica no painel e não aparece no site", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    const { error } = await adminClient()
      .from("activity_sections")
      .insert({ activity_id: activity.id, kind: "pessoas", title: "Jogadores", sort_order: 1 });
    if (error) throw error;
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/atividades/${activity.id}`);
    const row = await openOwn(page, "Jogadores (0)");
    const add = async (name: string, authorised: boolean) => {
      await row.getByRole("button", { name: "+ Pessoa" }).click();
      const form = row.locator("form").filter({ hasText: "Acrescentar pessoa" });
      await form.getByLabel("Nome da pessoa").fill(name);
      if (authorised) await form.getByLabel("Autorizou aparecer no site").check();
      await form.getByRole("button", { name: "Acrescentar pessoa" }).click();
      await expect(row.getByText(name, { exact: true })).toBeVisible();
    };
    await add("Pessoa autorizada", true);
    await add("Pessoa por autorizar", false);

    const site = await context.newPage();
    await site.goto(`/atividades/${activity.slug}`);
    await site.getByRole("tab", { name: "Jogadores" }).click();
    await expect(site.getByText("Pessoa autorizada")).toBeVisible();
    expect(await site.content()).not.toContain("Pessoa por autorizar");
    await context.close();
  });

  test("depois de guardar, a parte editada fecha-se e o ecrã não sai do sítio", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    const { error } = await adminClient()
      .from("teams")
      .insert({ activity_id: activity.id, name: `Seniores ${tag}` });
    if (error) throw error;
    // Muitos jogadores, para a página ser mais comprida do que o ecrã.
    const { data: tab } = await adminClient()
      .from("activity_sections")
      .select("id")
      .eq("activity_id", activity.id)
      .eq("kind", "equipas")
      .single();
    await adminClient()
      .from("activity_section_items")
      .insert(
        Array.from({ length: 16 }, (_, index) => ({
          section_id: tab!.id,
          title: `Colega ${index + 1}`,
          sort_order: index + 1,
        })),
      );
    const { context, page } = await staffPage(browser, baseURL!, direcao!, {
      viewport: { width: 1280, height: 1000 },
    });
    await page.goto(`/admin/atividades/${activity.id}`);
    const top = async (locator: Locator) => (await locator.boundingBox())!.y;
    /** Guarda e confirma: aviso, caixa fechada e a mesma linha no mesmo ponto do ecrã. */
    const saveAndStay = async (submit: Locator, anchor: Locator, sign: string) => {
      // O clique deslocaria a página até ao botão: desloca-se antes de medir.
      await submit.scrollIntoViewIfNeeded();
      const before = await top(anchor);
      await submit.click();
      await expect(savedSign(page)).toHaveText(sign);
      await expect(submit).toBeHidden();
      // Durante um segundo, enquanto chegam os dados novos, a linha não se mexe. (Não se
      // espera por "networkidle": o Next deixa pedidos antecipados sem anunciar o fim.)
      for (let sample = 0; sample < 10; sample++) {
        expect(Math.abs((await top(anchor)) - before)).toBeLessThan(5);
        await page.waitForTimeout(100);
      }
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    };

    const row = await openPart(page, "Jogadores");
    const add = row.getByRole("button", { name: "+ Jogador" });
    await add.click();
    await row.getByLabel("Nome do jogador").first().fill("Primeiro jogador");
    const heading = row.getByRole("heading", { name: "Jogadores" });
    await heading.evaluate((element) => {
      window.scrollBy(0, element.getBoundingClientRect().top - 200);
    });
    await saveAndStay(
      row.getByRole("button", { name: "Acrescentar jogador" }),
      heading,
      "Jogador acrescentado.",
    );
    // O separador continua aberto, com o jogador novo na lista.
    const added = row.getByRole("listitem").filter({ hasText: "Primeiro jogador" });
    await expect(added).toBeVisible();
    await expect(added.getByTitle("Sem fotografia")).toBeVisible();

    // Alguém do meio da lista, para haver página por baixo quando a caixa se fecha.
    const player = row.getByRole("listitem").filter({ hasText: "Colega 3" });
    await player.getByRole("button", { name: "Editar" }).click();
    await player.getByLabel("Posição").fill("Médio");
    await saveAndStay(
      player.getByRole("button", { name: "Guardar alterações" }),
      player,
      "Guardado com sucesso.",
    );
    await expect(player).toContainText("Médio");

    await player.getByRole("button", { name: "Editar" }).click();
    await player.getByRole("button", { name: "Eliminar" }).click();
    await saveAndStay(
      page.getByRole("dialog").getByRole("button", { name: "Eliminar" }),
      heading,
      "Eliminado da lista.",
    );
    await expect(player).toHaveCount(0);

    // Num ecrã baixo o formulário não cabe: ao gravar, volta-se ao título, sem ficar
    // escondido pela barra fixa do topo.
    await page.setViewportSize({ width: 1280, height: 420 });
    await add.click();
    await row.getByLabel("Nome do jogador").first().fill("Segundo jogador");
    await row.getByRole("button", { name: "Acrescentar jogador" }).click();
    await expect(savedSign(page)).toHaveText("Jogador acrescentado.");
    await expect.poll(() => top(heading)).toBeGreaterThan(64);
    expect(await top(heading)).toBeLessThan(200);
    await page.setViewportSize({ width: 1280, height: 1000 });

    // Os dados principais da atividade também se guardam sem sair da página.
    await page.getByRole("tab", { name: "Informação" }).click();
    await openMoreOptions(page);
    await page.getByLabel("Resumo").fill("Resumo novo.");
    await expect(page.getByRole("tab", { name: "Informação (por guardar)" })).toBeVisible();
    // Mudar de separador e voltar não perde o que se escreveu.
    await openPart(page, "Horários");
    await expect(page.getByRole("button", { name: "Guardar", exact: true })).toHaveCount(0);
    await page.getByRole("tab", { name: "Informação" }).click();
    await expect(page.getByLabel("Resumo")).toHaveValue("Resumo novo.");
    await page.getByRole("button", { name: "Guardar", exact: true }).click();
    await expect(savedSign(page)).toHaveText("Guardado com sucesso.");
    await expect(page.getByRole("tab", { name: "Informação", exact: true })).toBeVisible();
    await openMoreOptions(page);
    await expect(page.getByLabel("Resumo")).toHaveValue("Resumo novo.");
    await context.close();
  });

  test("Subir e Descer mudam a ordem logo, antes de o servidor responder", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    const { data: tab } = await adminClient()
      .from("activity_sections")
      .insert({ activity_id: activity.id, kind: "lista", title: "Peças", sort_order: 1 })
      .select("id")
      .single();
    const names = ["Peça A", "Peça B", "Peça C"];
    await adminClient()
      .from("activity_section_items")
      .insert(
        names.map((title, index) => ({
          section_id: tab!.id,
          title,
          is_public: true,
          sort_order: index + 1,
        })),
      );
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/atividades/${activity.id}`);
    const row = await openOwn(page, "Peças (3)");
    const items = row.getByRole("listitem");
    await expect(items).toContainText(names);

    // O servidor fica à espera: a lista tem de mudar na mesma, com dois toques seguidos.
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/admin/atividades/**", async (route) => {
      if (route.request().method() === "POST") await held;
      await route.continue();
    });
    const down = page.getByRole("button", { name: "Descer «Peça A»" });
    await down.click();
    await expect(items).toContainText(["Peça B", "Peça A", "Peça C"], { timeout: 1000 });
    await expect(down).toBeFocused();
    await down.click();
    await expect(items).toContainText(["Peça B", "Peça C", "Peça A"], { timeout: 1000 });
    await expect(down).toBeDisabled();
    release();

    const saved = async () => {
      const { data } = await adminClient()
        .from("activity_section_items")
        .select("title")
        .eq("section_id", tab!.id)
        .order("sort_order");
      return data!.map((item) => item.title);
    };
    await expect.poll(saved).toEqual(["Peça B", "Peça C", "Peça A"]);
    await page.waitForLoadState("networkidle");
    await expect(items).toContainText(["Peça B", "Peça C", "Peça A"]);
    // O separador aberto fica no endereço: recarregar volta ao mesmo sítio.
    await page.reload();
    await expect(items).toContainText(["Peça B", "Peça C", "Peça A"]);
    await context.close();
  });

  test("horário com fim antes do início mostra o erro e mantém os valores", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/atividades/${activity.id}`);
    const region = await openAdd(page, "Horários");
    await region.getByLabel("Dia da semana").selectOption({ label: "Sexta-feira" });
    await region.getByLabel("Início").fill("20:00");
    await region.getByLabel("Fim").fill("19:00");
    await region.getByRole("button", { name: "Guardar rascunho" }).click();
    await expect(region.getByText("O fim tem de ser depois do início.")).toBeVisible();
    await expect(region.getByLabel("Início")).toHaveValue("20:00");
    await expect(region.getByLabel("Dia da semana")).toHaveValue("5");
    await context.close();
  });

  test("horário com «A partir de» no futuro aparece com «A partir de»", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/atividades/${activity.id}`);
    const region = await openAdd(page, "Horários");
    await region.getByLabel("Dia da semana").selectOption({ label: "Sábado" });
    await region.getByLabel("Início").fill("10:00");
    await region.getByLabel("Fim").fill("11:00");
    const nextYear = new Date().getUTCFullYear() + 1;
    await region.getByLabel("A partir de (opcional)").fill(`${nextYear}-09-07`);
    await region.getByRole("button", { name: "Publicar" }).click();
    await expect(savedSign(page)).toHaveText("Horário acrescentado.");

    const site = await context.newPage();
    await site.goto(`/atividades/${activity.slug}`);
    await site.getByRole("tab", { name: "Horários" }).click();
    await expect(
      site.getByRole("tabpanel", { name: "Horários" }).getByText("A partir de 7 de setembro"),
    ).toBeVisible();
    await context.close();
  });

  test("o editor acrescenta um horário mas não altera equipas nem responsáveis", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto(`/admin/atividades/${activity.id}`);
    for (const name of ["Dados da equipa", "Separadores da página", "Responsáveis"])
      await expect(
        (await openPart(page, name)).getByRole("button", { name: PARTS[name].add }),
      ).toHaveCount(0);
    const region = await openAdd(page, "Horários");
    await region.getByLabel("Dia da semana").selectOption({ label: "Segunda-feira" });
    await region.getByLabel("Início").fill("17:00");
    await region.getByLabel("Fim").fill("18:00");
    await region.getByRole("button", { name: "Guardar rascunho" }).click();
    await expect(savedSign(page)).toHaveText("Horário acrescentado.");
    const { data } = await adminClient()
      .from("schedules")
      .select("status, created_by")
      .eq("activity_id", activity.id);
    expect(data).toEqual([{ status: "draft", created_by: editor!.id }]);
    await context.close();
  });

  test("o editor não elimina um horário criado pela direção", async ({ browser, baseURL }) => {
    const activity = await seedActivity();
    const target = await seedSchedule(activity.id, direcao!.id);
    const decoy = await seedSchedule(activity.id, direcao!.id);

    const editorSession = await staffPage(browser, baseURL!, editor!);
    await editorSession.page.goto(`/admin/atividades/${activity.id}`);
    const seen = await openPart(editorSession.page, "Horários");
    await expect(seen.getByRole("listitem")).toHaveCount(2);
    await expect(seen.getByRole("button", { name: "Eliminar" })).toHaveCount(0);

    const direcaoSession = await staffPage(browser, baseURL!, direcao!);
    await direcaoSession.page.goto(`/admin/atividades/${activity.id}`);
    const item = (await openPart(direcaoSession.page, "Horários")).getByRole("listitem").first();
    await item.getByRole("button", { name: "Editar" }).click();
    await item.getByRole("button", { name: "Eliminar" }).click();
    const captured = await captureAction(
      direcaoSession.page,
      () => item.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click(),
      (body) => body.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, (id) => (id === decoy ? target : id)),
    );
    const editorResponse = await replayAction(editorSession.context, captured);
    expect(await editorResponse.text()).toContain(DELETE_DENIED);
    const { data } = await adminClient().from("schedules").select("id").eq("id", target);
    expect(data).toHaveLength(1);
    await Promise.all([editorSession.context.close(), direcaoSession.context.close()]);
  });

  test("a mesma pessoa com a mesma função duas vezes dá a mensagem de duplicado", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    const person = unique("Coordenador");
    const personId = await seedPerson(person);
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/atividades/${activity.id}`);
    // Lista desatualizada: a pessoa foi acrescentada entretanto noutro separador.
    await adminClient()
      .from("activity_staff")
      .insert({ activity_id: activity.id, person_id: personId, role_label: "Coordenador" });
    const region = await openAdd(page, "Responsáveis");
    const form = region.locator("form").filter({ hasText: "Acrescentar responsável" });
    await form.getByLabel("Pessoa").selectOption({ label: person });
    await form.getByLabel("Função").fill("Coordenador");
    await form.getByRole("button", { name: "Acrescentar responsável" }).click();
    await expect(form.getByRole("alert")).toHaveText(
      "Esta pessoa já tem esta função nesta atividade.",
    );
    await context.close();
  });

  test("quem já é responsável sai da lista de pessoas, menos na própria linha", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    const [first, second] = [unique("Responsável um"), unique("Responsável dois")];
    const firstId = await seedPerson(first);
    await seedPerson(second);
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/atividades/${activity.id}`);
    const region = await openAdd(page, "Responsáveis");
    const form = region.locator("form").filter({ hasText: "Acrescentar responsável" });
    const options = form.locator("option");
    await form.getByLabel("Pessoa").selectOption({ label: first });
    await form.getByLabel("Função").fill("Treinadora");
    await form.getByRole("button", { name: "Acrescentar responsável" }).click();
    await expect(savedSign(page)).toHaveText("Responsável acrescentado.");
    await expect(options.filter({ hasText: first })).toHaveCount(0);
    await expect(options.filter({ hasText: second })).toHaveCount(1);

    const row = region.getByRole("listitem").filter({ hasText: first });
    await row.getByRole("button", { name: "Editar" }).click();
    await expect(row.getByLabel("Pessoa")).toHaveValue(firstId);
    await context.close();
  });

  test("o editor não consegue gravar uma equipa por envio forçado", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity();
    const { data: teams, error } = await adminClient()
      .from("teams")
      .insert([
        { activity_id: activity.id, name: `Protegida ${tag}`, sort_order: 10 },
        { activity_id: activity.id, name: `Isco ${tag}`, sort_order: 20 },
      ])
      .select("id, name");
    if (error) throw error;
    const target = teams.find((t) => t.name.startsWith("Protegida"))!.id;
    const decoy = teams.find((t) => t.name.startsWith("Isco"))!.id;

    const direcaoSession = await staffPage(browser, baseURL!, direcao!);
    await direcaoSession.page.goto(`/admin/atividades/${activity.id}`);
    const item = (await openPart(direcaoSession.page, "Dados da equipa"))
      .getByRole("listitem")
      .filter({ has: direcaoSession.page.getByRole("button", { name: `Subir «Isco ${tag}»` }) });
    await item.getByRole("button", { name: "Editar" }).click();
    await item.getByLabel("Nome da equipa").fill(`Alterada ${tag}`);
    const captured = await captureAction(
      direcaoSession.page,
      () => item.getByRole("button", { name: "Guardar alterações" }).click(),
      (body) => body.replaceAll(decoy, target),
    );
    const editorSession = await staffPage(browser, baseURL!, editor!);
    await replayAction(editorSession.context, captured);
    const name = async () =>
      (await adminClient().from("teams").select("name").eq("id", target).single()).data?.name;
    expect(await name()).toBe(`Protegida ${tag}`);

    await replayAction(direcaoSession.context, captured);
    expect(await name()).toBe(`Alterada ${tag}`);
    await Promise.all([editorSession.context.close(), direcaoSession.context.close()]);
  });
});

test("a página da atividade cabe num ecrã de 360 px", async ({ browser, baseURL }) => {
  const activity = await seedActivity();
  const { context, page } = await staffPage(browser, baseURL!, direcao!, {
    viewport: { width: 360, height: 780 },
  });
  await page.goto(`/admin/atividades/${activity.id}`);
  await expect(page.getByRole("tab", { name: "Informação" })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  for (const name of Object.keys(PARTS)) {
    await openPart(page, name);
    expect(await hasNoHorizontalScroll(page), name).toBe(true);
  }
  // Ao recarregar volta-se ao mesmo separador, e vê-se qual é.
  await page.reload();
  const last = page.getByRole("tab", { name: "Página no site" });
  await expect(last).toHaveAttribute("aria-selected", "true");
  await expect(last).toBeInViewport({ ratio: 1 });
  // Com o teclado: a seta dá a volta, e só o separador aberto entra na ordem do Tab.
  await last.press("ArrowRight");
  const first = page.getByRole("tab", { name: "Informação" });
  await expect(first).toBeFocused();
  await expect(first).toHaveAttribute("aria-selected", "true");
  await expect(last).toHaveAttribute("tabindex", "-1");
  await expect(page.getByLabel("Nome", { exact: true })).toBeVisible();
  await context.close();
});
