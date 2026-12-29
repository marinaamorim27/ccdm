import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { adminClient } from "../support/supabase";
import {
  createStaff,
  openMoreOptions,
  removeStaff,
  staffPage,
  type StaffUser,
} from "./support/staff";

/** Navegação só com o teclado. */
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "As larguras são definidas no próprio teste.");
});

async function focusedInside(page: Page, selector: string) {
  return page.evaluate((sel) => Boolean(document.activeElement?.closest(sel)), selector);
}

test("«Saltar para o conteúdo» é o primeiro Tab e leva ao conteúdo", async ({ page }) => {
  // Repete-se: a falha era intermitente (o foco ficava no body e o Tab voltava ao menu).
  for (let attempt = 0; attempt < 10; attempt++) {
    await page.goto("/noticias");
    // A lista chega em streaming: espera-se que apareça, como faria quem a vê.
    await expect(page.locator("#conteudo ul a").first()).toBeVisible();
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Saltar para o conteúdo" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.locator("#conteudo")).toBeFocused();
    await page.keyboard.press("Tab");
    expect(await focusedInside(page, "#conteudo"), `tentativa ${attempt + 1}`).toBe(true);
  }
});

test("menu do telemóvel: abre com Enter, fecha com Esc e devolve o foco", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu" });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  expect(await focusedInside(page, "nav")).toBe(true);
  await page.keyboard.press("Escape");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(button).toBeFocused();
});

test("o formulário de contacto envia-se só com o teclado", async ({ page }) => {
  const message = `Mensagem de teste teclado ${randomUUID()}`;
  await page.setExtraHTTPHeaders({ "x-real-ip": `192.0.2.${Math.floor(Math.random() * 250)}` });
  await page.goto("/contactos");
  // O formulário chega em streaming e só responde depois da hidratação.
  await expect(page.getByLabel("Nome", { exact: true })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Nome", { exact: true }).focus();
  await page.keyboard.type("Pessoa do Teclado");
  await page.keyboard.press("Tab");
  await page.keyboard.type("teclado@example.com");
  // Avança até à mensagem, passando pelo telefone e pelo assunto sem os mudar.
  for (
    let i = 0;
    i < 5 &&
    !(await page
      .getByLabel("Mensagem", { exact: true })
      .evaluate((el) => el === document.activeElement));
    i++
  )
    await page.keyboard.press("Tab");
  await expect(page.getByLabel("Mensagem", { exact: true })).toBeFocused();
  await page.keyboard.type(message);
  await page.keyboard.press("Tab");
  await expect(page.getByLabel(/Autorizo o CCDM/)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByLabel(/Autorizo o CCDM/)).toBeChecked();
  for (
    let i = 0;
    i < 5 &&
    !(await page
      .getByRole("button", { name: "Enviar mensagem" })
      .evaluate((el) => el === document.activeElement));
    i++
  )
    await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Enviar mensagem" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Mensagem enviada");
  await adminClient().from("contact_messages").delete().eq("message", message);
});

test("o foco é visível nos elementos do site", async ({ page }) => {
  await page.goto("/contactos");
  const seen: string[] = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const style = getComputedStyle(el);
      const visible =
        (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) ||
        style.boxShadow !== "none";
      return { name: `${el.tagName} ${el.textContent?.trim().slice(0, 30) ?? ""}`, visible };
    });
    if (!info) continue;
    expect(info.visible, `foco invisível em ${info.name}`).toBe(true);
    seen.push(info.name);
  }
  expect(seen.length).toBeGreaterThanOrEqual(5);
});

test.describe("painel", () => {
  let editor: StaffUser | undefined;
  let newsId = "";
  test.beforeAll(async ({}, testInfo) => {
    if (testInfo.project.name !== "desktop") return;
    editor = await createStaff("editor");
    const { data, error } = await adminClient()
      .from("news")
      .insert({
        slug: `teclado-${randomUUID().slice(0, 8)}`,
        title: "Notícia para o teste de teclado",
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
  });

  test("o diálogo de eliminar prende o foco e fecha com Esc", async ({ browser, baseURL }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto(`/admin/noticias/${newsId}`);
    await openMoreOptions(page);
    const open = page.getByRole("button", { name: "Eliminar", exact: true });
    // Só aceita o foco depois de a página estar pronta.
    await expect(open).toBeEnabled();
    await open.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    expect(await focusedInside(page, "dialog")).toBe(true);
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Tab");
      const inside = await focusedInside(page, "dialog");
      const onBody = await page.evaluate(() => document.activeElement === document.body);
      expect(inside || onBody, "o foco saiu do diálogo para a página").toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
    await context.close();
  });
});
