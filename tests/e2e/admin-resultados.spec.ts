import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { adminClient } from "../support/supabase";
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
let editor2: StaffUser | undefined;
const tag = randomUUID().slice(0, 8);
let activity: { id: string; slug: string };
let teamName: string;
let teamId: string;

test.beforeAll(async () => {
  [editor, editor2] = await Promise.all([createStaff("editor"), createStaff("editor")]);
  const admin = adminClient();
  const { data, error } = await admin
    .from("activities")
    .insert({
      name: `Basquetebol ${tag}`,
      slug: `teste-resultados-${tag}`,
      category: "desporto",
      status: "published",
      published_at: new Date(Date.now() - 60_000).toISOString(),
    })
    .select("id, slug")
    .single();
  if (error) throw error;
  activity = data;
  teamName = `Juniores ${tag}`;
  const team = await admin
    .from("teams")
    .insert({ activity_id: activity.id, name: teamName })
    .select("id")
    .single();
  if (team.error) throw team.error;
  teamId = team.data.id;
});

test.afterAll(async () => {
  if (activity) await adminClient().from("activities").delete().eq("id", activity.id);
  await Promise.all([removeStaff(editor), removeStaff(editor2)]);
});

async function fillGame(page: Page, opponent: string) {
  await page.getByLabel("Equipa").selectOption({ label: teamName });
  await page.getByLabel("Adversário (opcional)").fill(opponent);
  await page.getByRole("radio", { name: /^Casa/ }).check();
  await page.getByLabel("Marcados").fill("3");
  await page.getByLabel("Sofridos").fill("1");
}

const resultsSection = (page: Page) => page.getByRole("tabpanel", { name: "Resultados" });

test.describe("resultados", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  });

  test("o editor regista um jogo no telemóvel e vê-o no site", async ({ browser, baseURL }) => {
    const opponent = `Adversário ${randomUUID().slice(0, 6)}`;
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/admin/resultados/novo");
    await fillGame(page, opponent);
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByText("Publicado.")).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/resultados\?guardado=publish$/);
    await expect(page.getByRole("link", { name: "Novo resultado" })).toHaveAttribute(
      "href",
      "/admin/resultados/novo",
    );

    const site = await context.newPage();
    await site.goto(`/atividades/${activity.slug}`);
    await site.getByRole("tab", { name: "Resultados" }).click();
    const section = resultsSection(site);
    await expect(section.getByText(opponent)).toBeVisible();
    await expect(section.getByText("3–1").first()).toBeVisible();
    await context.close();
  });

  test("uma classificação mostra o texto no site", async ({ browser, baseURL }) => {
    const text = `3.º lugar, corta-mato ${randomUUID().slice(0, 4)}`;
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto("/admin/resultados/novo");
    await page.getByLabel("Equipa").selectOption({ label: teamName });
    await page.getByRole("radio", { name: /^Classificação/ }).check();
    await page.getByLabel("Texto da classificação").fill(text);
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByText("Publicado.")).toBeVisible();

    const site = await context.newPage();
    await site.goto(`/atividades/${activity.slug}`);
    await site.getByRole("tab", { name: "Resultados" }).click();
    await expect(resultsSection(site).getByText(text)).toBeVisible();
    await context.close();
  });

  test("o tipo Classificação esconde os campos do marcador", async ({ browser, baseURL }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto("/admin/resultados/novo");
    await expect(page.getByLabel("Marcados")).toBeVisible();
    await expect(page.getByLabel("Texto da classificação")).toBeHidden();
    await page.getByRole("radio", { name: /^Classificação/ }).check();
    await expect(page.getByLabel("Marcados")).toBeHidden();
    await expect(page.getByLabel("Adversário (opcional)")).toBeHidden();
    await expect(page.getByLabel("Texto da classificação")).toBeVisible();
    await context.close();
  });

  test("Retirar do site tira o resultado da página da atividade", async ({ browser, baseURL }) => {
    const opponent = `Retirado ${randomUUID().slice(0, 6)}`;
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto("/admin/resultados/novo");
    await fillGame(page, opponent);
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByText("Publicado.")).toBeVisible();
    await page.getByRole("link").filter({ hasText: opponent }).first().click();
    await openMoreOptions(page);
    await page.getByRole("button", { name: "Retirar do site" }).click();
    await expect(page.getByText("Retirado do site.")).toBeVisible();

    const site = await context.newPage();
    await site.goto(`/atividades/${activity.slug}`);
    await expect(site.getByText(opponent)).toHaveCount(0);
    await context.close();
  });

  test("o editor não elimina um resultado criado por outra pessoa", async ({
    browser,
    baseURL,
  }) => {
    const admin = adminClient();
    const insert = (opponent: string, createdBy: string) =>
      admin
        .from("results")
        .insert({
          team_id: teamId,
          played_on: "2026-12-01",
          opponent,
          score_for: 1,
          score_against: 1,
          created_by: createdBy,
        })
        .select("id")
        .single();
    const target = (await insert(`Alheio ${tag}`, editor2!.id)).data!.id;
    const own = (await insert(`Próprio ${tag}`, editor!.id)).data!.id;

    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto(`/admin/resultados/${target}`);
    await expect(page.getByRole("button", { name: "Eliminar" })).toHaveCount(0);

    await page.goto(`/admin/resultados/${own}`);
    await openMoreOptions(page);
    await page.getByRole("button", { name: "Eliminar" }).click();
    const captured = await captureAction(
      page,
      () => page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click(),
      (body) => body.replaceAll(own, target),
    );
    const response = await replayAction(context, captured);
    expect(await response.text()).toContain(DELETE_DENIED);
    const { data } = await admin.from("results").select("id").eq("id", target);
    expect(data).toHaveLength(1);
    await context.close();
  });
});

test("a 360 px não há deslocamento horizontal", async ({ browser, baseURL }) => {
  const { context, page } = await staffPage(browser, baseURL!, editor!, {
    viewport: { width: 360, height: 780 },
  });
  for (const path of ["/admin/resultados", "/admin/resultados/novo"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await hasNoHorizontalScroll(page)).toBe(true);
  }
  await context.close();
});
