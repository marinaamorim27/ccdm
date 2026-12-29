import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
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

let editor: StaffUser | undefined;
let direcao: StaffUser | undefined;
const tag = randomUUID().slice(0, 8);
const unique = (label: string) => `${label} ${tag}-${randomUUID().slice(0, 4)}`;

test.beforeAll(async () => {
  [editor, direcao] = await Promise.all([createStaff("editor"), createStaff("direcao")]);
});

test.afterAll(async () => {
  await adminClient().from("activities").delete().like("name", `%${tag}%`);
  await Promise.all([removeStaff(editor), removeStaff(direcao)]);
});

async function seedActivity(name: string, extra: Record<string, unknown> = {}) {
  const { data, error } = await adminClient()
    .from("activities")
    .insert({
      name,
      slug: `teste-${randomUUID().slice(0, 12)}`,
      category: "desporto",
      ...extra,
    })
    .select("id, slug")
    .single();
  if (error) throw error;
  return data;
}

async function activityRow(id: string) {
  const { data } = await adminClient()
    .from("activities")
    .select("name, status, operating_status, slug")
    .eq("id", id)
    .maybeSingle();
  return data;
}

test.describe("atividades", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  });

  test("a direção cria uma atividade planeada, publica-a e o site mostra-a como planeada", async ({
    browser,
    baseURL,
  }) => {
    const name = unique("Ginástica");
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/atividades/nova");
    await page.getByLabel("Nome", { exact: true }).fill(name);
    await page.getByLabel("Categoria").selectOption("desporto");
    await expect(page.getByRole("radio", { name: /Planeada/ })).toBeChecked();
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByRole("status").first()).toHaveText("Publicado.");
    await expect(page).toHaveURL(/\/admin\/atividades\?guardado=publish$/);
    await page.getByRole("main").getByRole("link", { name }).click();
    await expect(page).toHaveURL(/\/admin\/atividades\/[0-9a-f-]{36}$/);
    const id = page.url().split("/").pop()!.split("?")[0];
    const row = await activityRow(id);
    expect(row?.status).toBe("published");
    expect(row?.operating_status).toBe("planeada");

    const site = await context.newPage();
    await site.goto(`/atividades/${row!.slug}`);
    await expect(site.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(site.getByText("Planeada", { exact: true })).toBeVisible();
    await expect(site.getByText("Em funcionamento")).toHaveCount(0);
    await context.close();
  });

  test("o editor abre a atividade só para leitura", async ({ browser, baseURL }) => {
    const { id } = await seedActivity(unique("Teatro"));
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto(`/admin/atividades/${id}`);
    await expect(page.getByText("Só a Direção altera os dados da atividade.")).toBeVisible();
    await expect(page.getByLabel("Nome", { exact: true })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Publicar" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Eliminar" })).toHaveCount(0);
    await page.goto("/admin/atividades");
    await expect(page.getByRole("link", { name: "Nova atividade" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Subir/ })).toHaveCount(0);
    await context.close();
  });

  test("o editor não consegue gravar a atividade por envio forçado", async ({
    browser,
    baseURL,
  }) => {
    const targetName = unique("Atividade protegida");
    const target = await seedActivity(targetName);
    const decoy = await seedActivity(unique("Atividade isco"));

    const direcaoSession = await staffPage(browser, baseURL!, direcao!);
    await direcaoSession.page.goto(`/admin/atividades/${decoy.id}`);
    await direcaoSession.page.getByLabel("Nome", { exact: true }).fill(`Alterada ${tag}`);
    const captured = await captureAction(
      direcaoSession.page,
      () => direcaoSession.page.getByRole("button", { name: "Guardar rascunho" }).click(),
      (body) => body.replaceAll(decoy.id, target.id).replaceAll(decoy.slug, target.slug),
    );
    const editorSession = await staffPage(browser, baseURL!, editor!);
    await replayAction(editorSession.context, captured);
    expect((await activityRow(target.id))?.name).toBe(targetName);

    await replayAction(direcaoSession.context, captured);
    expect((await activityRow(target.id))?.name).toBe(`Alterada ${tag}`);
    await Promise.all([editorSession.context.close(), direcaoSession.context.close()]);
  });

  test("sem ordem escolhida, o site segue a mesma ordem do painel", async ({
    browser,
    baseURL,
  }) => {
    // Criadas pela ordem contrária à alfabética, com a ordem que o painel dá às novas.
    const names = [unique("Zumba"), unique("Aeróbica")];
    const extra = {
      operating_status: "ativa",
      status: "published",
      published_at: new Date(Date.now() - 60_000).toISOString(),
      sort_order: 1_000_000,
    };
    const { id } = await seedActivity(names[0], extra);
    await seedActivity(names[1], extra);
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    // Gravar (sem mexer na ordem) atualiza logo a lista do site.
    await page.goto(`/admin/atividades/${id}`);
    await openMoreOptions(page);
    await page.getByLabel("Resumo").fill("Resumo de teste.");
    await page.getByRole("button", { name: "Guardar", exact: true }).click();
    await expect(page.locator("[data-aviso]")).toHaveText("Guardado com sucesso.");
    for (const path of ["/admin/atividades", "/atividades"]) {
      await page.goto(path);
      await expect(page.locator("main").getByText(names[1]).first()).toBeVisible();
      const links = await page.locator("main").getByRole("link").allInnerTexts();
      const position = (name: string) =>
        links.findIndex((text) => text.toLowerCase().includes(name.toLowerCase()));
      expect(position(names[0]), path).toBeGreaterThanOrEqual(0);
      expect(position(names[0]), path).toBeLessThan(position(names[1]));
    }
    await context.close();
  });

  test("Subir na lista troca a ordem", async ({ browser, baseURL }) => {
    const first = unique("Primeira");
    const second = unique("Segunda");
    await seedActivity(first, { sort_order: 900_000 });
    await seedActivity(second, { sort_order: 900_001 });
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/atividades");
    await clickAndSave(page, page.getByRole("button", { name: `Subir «${second}»` }));
    await expect
      .poll(async () => {
        const names = await page.getByRole("listitem").getByRole("link").allInnerTexts();
        return names.indexOf(second) < names.indexOf(first);
      })
      .toBe(true);
    await context.close();
  });

  test("eliminar uma atividade sem resultados mostra as contagens e apaga", async ({
    browser,
    baseURL,
  }) => {
    const activity = await seedActivity(unique("Atividade a eliminar"));
    await adminClient()
      .from("teams")
      .insert({ activity_id: activity.id, name: `Equipa ${tag}` });
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/atividades/${activity.id}`);
    await openMoreOptions(page);
    await page.getByRole("button", { name: "Eliminar" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(
      "Também são apagados: 1 equipa, 0 horários, 0 responsáveis e os separadores da página.",
    );
    await dialog.getByRole("button", { name: "Eliminar" }).click();
    await expect(page).toHaveURL(/\/admin\/atividades\?eliminada=1$/);
    expect(await activityRow(activity.id)).toBeNull();
    await context.close();
  });
});

test("o formulário de atividade cabe num ecrã de 360 px", async ({ browser, baseURL }) => {
  const { context, page } = await staffPage(browser, baseURL!, direcao!, {
    viewport: { width: 360, height: 780 },
  });
  await page.goto("/admin/atividades/nova");
  await expect(page.getByRole("heading", { name: "Nova atividade" })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});
