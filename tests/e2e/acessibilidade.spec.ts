import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { adminClient } from "../support/supabase";
import { expectNoA11yViolations, WIDTHS } from "./support/a11y";
import {
  adminPage,
  createAdmin,
  createStaff,
  hasNoHorizontalScroll,
  openMoreOptions,
  removeStaff,
  staffPage,
  type StaffUser,
} from "./support/staff";

/**
 * Acessibilidade (axe, WCAG 2.1 A e AA: zero violações graves ou críticas) e
 * ausência de deslocação horizontal. Corre só num projeto do Playwright: as
 * larguras são definidas aqui.
 */
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "As larguras são definidas no próprio teste.");
});

const PUBLIC_PAGES = [
  "/",
  "/atividades",
  "/atividades/futebol-senior",
  "/agenda",
  "/agenda/jogo-exemplo",
  "/noticias",
  "/noticias/teatro-exemplo",
  "/galeria",
  "/galeria/treinos-exemplo",
  "/sobre",
  "/contactos",
  "/privacidade",
  "/pagina-que-nao-existe",
];

for (const width of WIDTHS) {
  test(`site público a ${width} px`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    for (const path of PUBLIC_PAGES) {
      await page.goto(path);
      await expectNoA11yViolations(page, `${path} a ${width} px`);
      expect.soft(await hasNoHorizontalScroll(page), `deslocação horizontal em ${path}`).toBe(true);
    }
  });
}

test("menu do telemóvel aberto", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "true");
  await expectNoA11yViolations(page, "menu aberto");
});

test("formulário de contacto com erros", async ({ page }) => {
  await page.goto("/contactos");
  await page.getByRole("button", { name: "Enviar mensagem" }).click();
  await expect(page.getByText(/indique|escreva|obrigat|autoriz/i).first()).toBeVisible();
  await expectNoA11yViolations(page, "contacto com erros");
});

test("entrada do painel", async ({ page }) => {
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/admin/entrar");
    await expectNoA11yViolations(page, `/admin/entrar a ${width} px`);
    expect(await hasNoHorizontalScroll(page)).toBe(true);
  }
});

test.describe("painel", () => {
  let editor: StaffUser | undefined;
  let admin: StaffUser | undefined;
  let newsId = "";

  test.beforeAll(async ({}, testInfo) => {
    if (testInfo.project.name !== "desktop") return;
    editor = await createStaff("editor");
    admin = await createAdmin();
    const { data, error } = await adminClient()
      .from("news")
      .insert({
        slug: `a11y-${randomUUID().slice(0, 8)}`,
        title: "Notícia para verificar a acessibilidade",
        created_by: editor.id,
        updated_by: editor.id,
      })
      .select("id")
      .single();
    if (error) throw error;
    newsId = data.id;
  });

  test.afterAll(async () => {
    if (newsId) await adminClient().from("news").delete().eq("id", newsId);
    await removeStaff(editor);
    await removeStaff(admin);
  });

  const EDITOR_PAGES = [
    "/admin",
    "/admin/noticias",
    "/admin/noticias/nova",
    "/admin/fotografias",
    "/admin/galerias",
    "/admin/conta",
  ];

  for (const width of [360, 1280]) {
    test(`páginas do editor a ${width} px`, async ({ browser, baseURL }) => {
      test.setTimeout(120_000);
      const { context, page } = await staffPage(browser, baseURL!, editor!, {
        viewport: { width, height: 900 },
      });
      for (const path of [...EDITOR_PAGES, `/admin/noticias/${newsId}`]) {
        await page.goto(path);
        await expectNoA11yViolations(page, `${path} a ${width} px`);
        expect
          .soft(await hasNoHorizontalScroll(page), `deslocação horizontal em ${path}`)
          .toBe(true);
      }
      await context.close();
    });

    test(`páginas do administrador a ${width} px`, async ({ browser, baseURL }) => {
      test.setTimeout(120_000);
      const { context, page } = await adminPage(browser, baseURL!, admin!, {
        viewport: { width, height: 900 },
      });
      for (const path of [
        "/admin/equipa",
        "/admin/mensagens",
        "/admin/historico",
        "/admin/conta",
        "/admin/paginas",
      ]) {
        await page.goto(path);
        await expectNoA11yViolations(page, `${path} a ${width} px`);
        expect
          .soft(await hasNoHorizontalScroll(page), `deslocação horizontal em ${path}`)
          .toBe(true);
      }
      await context.close();
    });
  }

  test("atividade (todos os separadores) e galeria no painel", async ({ browser, baseURL }) => {
    test.setTimeout(120_000);
    const read = async (table: "activities" | "galleries") =>
      (await adminClient().from(table).select("id").order("created_at").limit(1).single()).data!.id;
    const [activityId, galleryId] = await Promise.all([read("activities"), read("galleries")]);
    const { context, page } = await adminPage(browser, baseURL!, admin!);
    await page.goto(`/admin/atividades/${activityId}`);
    const tabs = page.getByRole("tab");
    await expect(tabs.first()).toBeVisible();
    const total = await tabs.count();
    expect(total).toBeGreaterThanOrEqual(5);
    for (let index = 0; index < total; index++) {
      await tabs.nth(index).click();
      await expect(tabs.nth(index)).toHaveAttribute("aria-selected", "true");
      await expectNoA11yViolations(page, `atividade, separador ${index + 1}`);
    }
    await page.goto(`/admin/galerias/${galleryId}`);
    await expect(page.getByRole("heading", { name: "Fotografias" })).toBeVisible();
    await expectNoA11yViolations(page, "galeria");
    await context.close();
  });

  test("edição de resultado, pessoa, local e página, contactos e direção", async ({
    browser,
    baseURL,
  }) => {
    test.setTimeout(120_000);
    const db = adminClient();
    const read = async (table: "teams" | "people" | "locations") =>
      (await db.from(table).select("id").order("created_at").limit(1).single()).data!.id;
    const [team, person, location] = await Promise.all([
      read("teams"),
      read("people"),
      read("locations"),
    ]);
    // Rascunho: não aparece no site nem interfere com os outros testes.
    const { data: draft, error } = await db
      .from("results")
      .insert({ team_id: team, played_on: "2026-12-01", score_for: 1, score_against: 0 })
      .select("id")
      .single();
    if (error) throw error;
    const result = draft.id;
    const { context, page } = await adminPage(browser, baseURL!, admin!);
    for (const width of [360, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of [
        `/admin/resultados/${result}`,
        `/admin/pessoas/${person}`,
        `/admin/locais/${location}`,
        "/admin/paginas/missao",
      ]) {
        await page.goto(path);
        await expect(page.getByRole("button", { name: "Guardar" }).first()).toBeVisible();
        await openMoreOptions(page);
        await expectNoA11yViolations(page, `${path} a ${width} px`);
        expect.soft(await hasNoHorizontalScroll(page), path).toBe(true);
      }
      for (const [path, add] of [
        ["/admin/contactos", "+ Contacto"],
        ["/admin/direcao", "+ Membro"],
      ]) {
        await page.goto(path);
        await page.getByRole("button", { name: add }).click();
        await expectNoA11yViolations(page, `${path} a ${width} px`);
        expect.soft(await hasNoHorizontalScroll(page), path).toBe(true);
      }
    }
    await db.from("results").delete().eq("id", result);
    await context.close();
  });

  test("formulário com erro e diálogo de eliminar aberto", async ({ browser, baseURL }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto("/admin/noticias/nova");
    await page
      .getByRole("button", { name: /Guardar|Criar/ })
      .first()
      .click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await expectNoA11yViolations(page, "notícia nova com erro");

    await page.goto(`/admin/noticias/${newsId}`);
    await openMoreOptions(page);
    await expectNoA11yViolations(page, "notícia com mais opções abertas");
    await page.getByRole("button", { name: "Eliminar", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoA11yViolations(page, "diálogo de eliminar");
    await context.close();
  });
});

test.describe("«A minha conta» a 360 px", () => {
  let admin: StaffUser | undefined;
  test.beforeAll(async ({}, testInfo) => {
    if (testInfo.project.name === "desktop") admin = await createAdmin();
  });
  test.afterAll(async () => removeStaff(admin));

  test("a função não se parte a meio e o botão não transborda", async ({ browser, baseURL }) => {
    const { context, page } = await adminPage(browser, baseURL!, admin!, {
      viewport: { width: 360, height: 800 },
    });
    await page.goto("/admin/conta");
    const line = page.locator("main p").filter({ hasText: "(Administrador)" }).first();
    await expect(line).toContainText(admin!.email);
    // Com um email longo, "break-all" partia "Administrador" a meio. A função tem
    // de estar num elemento que não quebra.
    const roleStyle = await line.evaluate((paragraph) => {
      const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.textContent!.includes("Administrador")) {
          const style = getComputedStyle(node.parentElement!);
          return `${style.whiteSpace}|${style.wordBreak}`;
        }
      }
      return "não encontrado";
    });
    expect(roleStyle).toBe("nowrap|normal");
    const overflow = await page
      .getByRole("button", { name: "Enviar ligação para mudar a palavra-passe" })
      .evaluate((button) => button.scrollHeight > button.clientHeight + 1);
    expect(overflow).toBe(false);
    await context.close();
  });
});
