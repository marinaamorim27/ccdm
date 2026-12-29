import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { adminClient } from "../support/supabase";
import {
  createStaff,
  hasNoHorizontalScroll,
  removeStaff,
  staffPage,
  type StaffUser,
} from "./support/staff";

let editor: StaffUser | undefined;

test.beforeAll(async () => {
  editor = await createStaff("editor");
});
test.afterAll(async () => {
  await removeStaff(editor);
});

test("o editor vê o menu com Notícias, Eventos e Fotografias e os atalhos", async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Menu lateral só no computador.");
  const { context, page } = await staffPage(browser, baseURL!, editor!);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Painel de gestão" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Painel" });
  for (const name of ["Início", "Notícias", "Eventos", "Fotografias"]) {
    await expect(nav.getByRole("link", { name })).toBeVisible();
  }
  await expect(page.getByRole("link", { name: "Nova notícia" })).toHaveAttribute(
    "href",
    "/admin/noticias/nova",
  );
  await expect(page.getByRole("link", { name: "Novo evento" })).toHaveAttribute(
    "href",
    "/admin/eventos/novo",
  );
  await expect(page.getByRole("link", { name: /Ver site/ })).toHaveAttribute("href", "/");
  await expect(page.getByText("Editor", { exact: true })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});

test("no telemóvel o menu abre num botão e não há deslocação horizontal em 360 px", async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== "telemovel", "Só no telemóvel.");
  const { context, page } = await staffPage(browser, baseURL!, editor!, {
    viewport: { width: 360, height: 780 },
    isMobile: true,
    hasTouch: true,
  });
  await page.goto("/admin");
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  const button = page.getByRole("button", { name: "Menu" });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page
    .getByRole("navigation", { name: "Painel" })
    .getByRole("link", { name: "Notícias" })
    .click();
  await expect(page).toHaveURL(/\/admin\/noticias$/);
  await context.close();
});

test("a barra do topo e o menu ficam à vista ao descer, e o menu mostra as atividades", async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Escreve dados e usa o menu lateral.");
  const admin = adminClient();
  const name = `Xadrez ${randomUUID().slice(0, 8)}`;
  const { data, error } = await admin
    .from("activities")
    .insert({ name, slug: `teste-${randomUUID().slice(0, 12)}`, category: "outro" })
    .select("id")
    .single();
  if (error) throw error;
  const { context, page } = await staffPage(browser, baseURL!, editor!, {
    viewport: { width: 1280, height: 480 },
  });
  try {
    await page.goto("/admin");
    const nav = page.getByRole("navigation", { name: "Painel" });
    const toggle = nav.getByRole("button", { name: "Lista de atividades" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(nav.getByRole("link", { name })).toBeHidden();
    await toggle.click();
    await nav.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(nav.getByRole("link", { name })).toHaveAttribute("aria-current", "page");

    // Ecrã baixo: a página desce, e o topo, o menu, a barra e os separadores ficam.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    for (const fixed of [
      page.getByRole("link", { name: "CCDM · Gestão" }),
      page.getByRole("heading", { level: 1, name }),
      page.getByRole("tab", { name: "Informação" }),
      nav.getByRole("link", { name }),
    ])
      await expect(fixed).toBeInViewport({ ratio: 1 });
    // O menu desliza por si até à última opção, sem mexer na página.
    const before = await page.evaluate(() => window.scrollY);
    const last = nav.getByRole("link", { name: "A minha conta" });
    await nav.hover();
    await page.mouse.wheel(0, 2000);
    await expect(last).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  } finally {
    await context.close();
    await admin.from("activities").delete().eq("id", data.id);
  }
});
