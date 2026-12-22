import { expect, test } from "@playwright/test";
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
