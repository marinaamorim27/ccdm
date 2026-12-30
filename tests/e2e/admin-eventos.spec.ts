import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { adminClient } from "../support/supabase";
import {
  createStaff,
  hasNoHorizontalScroll,
  removeStaff,
  staffPage,
  type StaffUser,
} from "./support/staff";

let editor: StaffUser | undefined;
let locationId: string | undefined;
const locationName = `Pavilhão de teste ${randomUUID().slice(0, 8)}`;

test.beforeAll(async () => {
  editor = await createStaff("editor");
  const { data, error } = await adminClient()
    .from("locations")
    .insert({ name: locationName })
    .select("id")
    .single();
  if (error) throw error;
  locationId = data.id;
});

test.afterAll(async () => {
  const admin = adminClient();
  if (editor) await admin.from("events").delete().eq("created_by", editor.id);
  if (locationId) await admin.from("locations").delete().eq("id", locationId);
  await removeStaff(editor);
});

const uniqueTitle = (label: string) => `${label} ${randomUUID().slice(0, 8)}`;
/** Data (AAAA-MM-DD) daqui a `days` dias. */
const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

async function eventByTitle(title: string) {
  const { data } = await adminClient()
    .from("events")
    .select("id, slug, status, starts_at, ends_at, all_day, location_id")
    .eq("title", title)
    .maybeSingle();
  return data;
}

async function seedEvent(title: string, startsAt: string) {
  const { error } = await adminClient()
    .from("events")
    .insert({
      title,
      slug: `teste-${randomUUID()}`,
      starts_at: startsAt,
      created_by: editor!.id,
      updated_by: editor!.id,
    });
  if (error) throw error;
}

async function fillBasics(page: Page, title: string, date: string) {
  await page.goto("/admin/eventos/novo");
  await page.getByLabel("Título").fill(title);
  await page.getByLabel("Data", { exact: true }).fill(date);
}

const showMoreTime = (page: Page) =>
  page.getByRole("button", { name: "+ Hora de fim, vários dias ou dia inteiro" }).click();

test.describe("Eventos", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Grava dados: corre só num projeto.");
  });

  test("editor cria e publica um evento com local da lista; aparece em /agenda", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const title = uniqueTitle("Torneio de futsal");
    await fillBasics(page, title, inDays(30));
    await page.getByLabel("Hora", { exact: true }).fill("21:30");
    await page
      .getByRole("combobox", { name: "Local (opcional)" })
      .selectOption({ label: locationName });
    await page.getByRole("textbox", { name: "Texto" }).click();
    await page.keyboard.type("Entrada livre.");
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page).toHaveURL(/\/admin\/eventos\?guardado=publish$/);
    await expect(page.getByRole("status").filter({ hasText: "Publicado." })).toBeVisible();

    const event = await eventByTitle(title);
    expect(event?.status).toBe("published");
    expect(event?.location_id).toBe(locationId);
    expect(event?.all_day).toBe(false);

    await page.goto("/agenda");
    const item = page.getByRole("listitem").filter({ hasText: title });
    await expect(item).toContainText("21:30");
    await expect(item).toContainText(locationName);
    await page.goto(`/agenda/${event!.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText("Entrada livre.")).toBeVisible();
    await context.close();
  });

  test("evento associado a uma atividade aparece na lista e na agenda dessa atividade", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const title = uniqueTitle("Estreia");
    // Atividade própria: as do seed têm identificadores que o formulário não aceita.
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
    await fillBasics(page, title, inDays(31));
    await page.getByRole("combobox", { name: "Atividade" }).selectOption({ label: name });
    await page.getByLabel("Hora", { exact: true }).fill("21:00");
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Publicado." })).toBeVisible();
    await page.goto(`/admin/eventos?q=${encodeURIComponent(title)}`);
    await expect(page.getByRole("row").filter({ hasText: title })).toContainText(name);

    await page.goto(`/atividades/${activity.slug}`);
    await page.getByRole("tab", { name: "Agenda" }).click();
    await expect(page.getByRole("tabpanel", { name: "Agenda" })).toContainText(title);
    await context.close();
    await adminClient().from("activities").delete().eq("id", activity.id);
  });

  test("fim antes do início mostra o erro junto ao campo e mantém o título e o texto", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const title = uniqueTitle("Evento com datas trocadas");
    const day = inDays(20);
    await fillBasics(page, title, day);
    await page.getByLabel("Hora", { exact: true }).fill("18:00");
    await showMoreTime(page);
    await page.getByLabel("Data de fim").fill(day);
    await page.getByLabel("Hora de fim").fill("17:00");
    await page.getByRole("textbox", { name: "Texto" }).click();
    await page.keyboard.type("Texto que não se pode perder.");
    await page.getByRole("button", { name: "Guardar rascunho" }).click();

    await expect(page.getByText("O fim tem de ser depois do início.")).toBeVisible();
    await expect(page.getByLabel("Data de fim")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel("Título")).toHaveValue(title);
    await expect(page.getByRole("textbox", { name: "Texto" })).toContainText(
      "Texto que não se pode perder.",
    );
    expect(await eventByTitle(title)).toBeNull();
    await context.close();
  });

  // Em rascunho, para não mudar a página inicial que outros testes estão a ver.
  test("escolher o evento em destaque: fica marcado na lista e substitui o anterior", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const label = "Mostrar em destaque na página inicial";
    const [first, second] = [uniqueTitle("Destaque um"), uniqueTitle("Destaque dois")];
    for (const title of [first, second]) {
      await fillBasics(page, title, inDays(40));
      await page.getByLabel("Hora", { exact: true }).fill("18:00");
      await page.getByLabel(label).check();
      await page.getByRole("button", { name: "Guardar rascunho" }).click();
      await expect(page).toHaveURL(/guardado=save/);
      await page.goto(`/admin/eventos?q=${encodeURIComponent(title)}`);
      await expect(page.getByRole("row").filter({ hasText: title })).toContainText("Em destaque");
    }
    await page.goto(`/admin/eventos?q=${encodeURIComponent(first)}`);
    const row = page.getByRole("row").filter({ hasText: first });
    await expect(row).toBeVisible();
    await expect(row).not.toContainText("Em destaque");

    await page.goto(`/admin/eventos?q=${encodeURIComponent(second)}`);
    await page.getByRole("link", { name: second }).click();
    await expect(page.getByLabel(label)).toBeChecked();
    await page.getByLabel(label).uncheck();
    await page.getByRole("button", { name: "Guardar rascunho" }).click();
    await expect(page).toHaveURL(/guardado=save/);
    await page.goto(`/admin/eventos?q=${encodeURIComponent(second)}`);
    await expect(page.getByRole("row").filter({ hasText: second })).not.toContainText(
      "Em destaque",
    );
    await context.close();
  });

  test("evento de dia inteiro aparece em /agenda sem hora", async ({ browser, baseURL }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const title = uniqueTitle("Feira do dia inteiro");
    await fillBasics(page, title, inDays(25));
    await showMoreTime(page);
    await page.getByLabel("Dia inteiro (sem hora marcada)").check();
    await expect(page.getByLabel("Hora", { exact: true })).toHaveCount(0);
    await page.getByLabel("Local (opcional)").selectOption({ label: "Outro local (escrever)" });
    await page.getByLabel("Nome do local").fill("Largo da feira");
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Publicado." })).toBeVisible();
    await page.getByRole("link", { name: title }).click();
    await expect(page.getByLabel("Dia inteiro (sem hora marcada)")).toBeChecked();

    const event = await eventByTitle(title);
    expect(event?.all_day).toBe(true);

    await page.goto("/agenda");
    const item = page.getByRole("listitem").filter({ hasText: title });
    await expect(item).toContainText("Largo da feira");
    await expect(item).not.toContainText(/\d{2}:\d{2}/);
    await context.close();
  });

  test("um erro mantém o local escolhido; local da lista e local escrito não se perdem ao gravar", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const place = page.getByRole("combobox", { name: "Local (opcional)" });
    const title = uniqueTitle("Evento com local");
    await fillBasics(page, title, inDays(22));
    await place.selectOption({ label: "Outro local (escrever)" });
    await page.getByLabel("Nome do local").fill("Adro da igreja");
    await page.getByRole("button", { name: "Guardar rascunho" }).click();
    await expect(page.getByText("Escolha a hora de início.")).toBeVisible();
    await expect(place.locator("option:checked")).toHaveText("Outro local (escrever)");
    await expect(page.getByLabel("Nome do local")).toHaveValue("Adro da igreja");
    await place.selectOption({ label: locationName });
    await page.getByLabel("Hora", { exact: true }).fill("18:00");
    await page.getByRole("button", { name: "Guardar rascunho" }).click();
    await expect(page).toHaveURL(/guardado=save/);

    const read = async () =>
      (
        await adminClient()
          .from("events")
          .select("id, location_id, location_note, ends_at")
          .eq("title", title)
          .single()
      ).data!;
    const event = await read();
    expect(event).toMatchObject({ location_id: locationId, location_note: null });

    // Dados antigos: local da lista e escrito, e hora de fim.
    const start = new Date(Date.now() + 22 * 86_400_000).getTime();
    await adminClient()
      .from("events")
      .update({
        location_note: "Entrada pelas traseiras",
        ends_at: new Date(start + 86_400_000).toISOString(),
      })
      .eq("id", event.id);
    const before = await read();
    await page.goto(`/admin/eventos/${event.id}`);
    await expect(page.getByLabel("Nome do local")).toHaveValue("Entrada pelas traseiras");
    await expect(page.getByLabel("Data de fim")).not.toHaveValue("");
    await page.getByRole("button", { name: "Guardar rascunho" }).click();
    await expect(page).toHaveURL(/guardado=save/);
    const after = await read();
    expect(after.location_id).toBe(locationId);
    expect(after.location_note).toBe("Entrada pelas traseiras");
    // O formulário guarda até ao minuto.
    expect(after.ends_at?.slice(0, 16)).toBe(before.ends_at?.slice(0, 16));
    await context.close();
  });

  test("gravar um evento passado volta à lista onde ele aparece", async ({ browser, baseURL }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    const title = uniqueTitle("Evento já realizado");
    await fillBasics(page, title, inDays(-10));
    await page.getByLabel("Hora", { exact: true }).fill("18:00");
    await page.getByRole("button", { name: "Guardar rascunho" }).click();
    await expect(page).toHaveURL(/\/admin\/eventos\?quando=passados&guardado=save$/);
    await expect(page.getByRole("link", { name: title })).toBeVisible();
    await context.close();
  });

  test("a lista do painel mostra próximos por omissão e passados no filtro", async ({
    browser,
    baseURL,
  }) => {
    const future = uniqueTitle("Evento futuro");
    const past = uniqueTitle("Evento passado");
    await seedEvent(future, new Date(Date.now() + 10 * 86_400_000).toISOString());
    await seedEvent(past, new Date(Date.now() - 10 * 86_400_000).toISOString());
    const { context, page } = await staffPage(browser, baseURL!, editor!);

    await page.goto("/admin/eventos");
    await expect(page.getByLabel("Quando")).toHaveValue("proximos");
    await expect(page.getByRole("link", { name: future })).toBeVisible();
    await expect(page.getByRole("link", { name: past })).toHaveCount(0);

    await page.getByLabel("Quando").selectOption("passados");
    await page.getByRole("button", { name: "Filtrar" }).click();
    await expect(page.getByRole("link", { name: past })).toBeVisible();
    await expect(page.getByRole("link", { name: future })).toHaveCount(0);
    await context.close();
  });
});

test("telemóvel 360 px: formulário do evento sem deslocação horizontal", async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== "telemovel", "Só no telemóvel.");
  const { context, page } = await staffPage(browser, baseURL!, editor!, {
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  });
  const { data: long, error } = await adminClient()
    .from("events")
    .insert({
      title: "Título muito comprido ".repeat(9).trim(),
      slug: `teste-${randomUUID()}`,
      starts_at: new Date(Date.now() + 86_400_000).toISOString(),
      created_by: editor!.id,
      updated_by: editor!.id,
    })
    .select("id")
    .single();
  if (error) throw error;
  await page.goto(`/admin/eventos/${long.id}`);
  await expect(page.getByRole("button", { name: "Publicar" })).toBeInViewport();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await page.goto("/admin/eventos/novo");
  await expect(page.getByRole("heading", { level: 1, name: "Novo evento" })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await expect(page.getByRole("button", { name: "Publicar" })).toBeInViewport();
  await page.goto("/admin/eventos");
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});
