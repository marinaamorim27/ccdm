import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { waitForEmail } from "../support/mailpit";
import {
  adminPage,
  createAdmin,
  createStaff,
  hasNoHorizontalScroll,
  removeStaff,
  staffPage,
  type StaffUser,
} from "./support/staff";

let editor: StaffUser | undefined;
let admin: StaffUser | undefined;

test.beforeAll(async () => {
  [editor, admin] = await Promise.all([createStaff("editor"), createAdmin()]);
});

test.afterAll(async () => {
  await Promise.all([removeStaff(editor), removeStaff(admin)]);
});

test.describe("a minha conta", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  });

  test("o aviso do nome desaparece depois de guardar o nome", async ({ browser, baseURL }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto("/admin");
    const warning = page.getByText(
      "Escreva o seu nome em «A minha conta» para aparecer no histórico.",
    );
    await expect(warning).toBeVisible();
    await page.getByRole("link", { name: "Escreva o seu nome" }).click();
    await expect(page).toHaveURL(/\/admin\/conta$/);

    const name = `Nome de Teste ${randomUUID().slice(0, 4)}`;
    await page.getByRole("textbox", { name: "Nome" }).fill(name);
    await page.getByRole("button", { name: "Guardar nome" }).click();
    await expect(page.getByRole("status")).toContainText("Nome guardado.");
    await expect(page.getByRole("complementary").getByText(name)).toBeVisible();

    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Painel de gestão" })).toBeVisible();
    await expect(warning).toHaveCount(0);
    await context.close();
  });

  test("pedir a ligação para mudar a palavra-passe", async ({ browser, baseURL }) => {
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto("/admin/conta");
    await page.getByRole("button", { name: "Enviar ligação para mudar a palavra-passe" }).click();
    await expect(page.getByRole("status")).toContainText(
      `Enviámos uma ligação para ${editor!.email}.`,
    );
    await waitForEmail(editor!.email, "Recuperar a palavra-passe");
    await context.close();
  });
});

test("estado da verificação em dois passos", async ({ browser, baseURL }) => {
  const own = await staffPage(browser, baseURL!, editor!);
  await own.page.goto("/admin/conta");
  const section = own.page.getByRole("region", { name: "Verificação em dois passos" });
  await expect(section).toContainText("Não ativa");
  await expect(section.getByRole("link", { name: /Ativar/ })).toHaveAttribute(
    "href",
    "/admin/seguranca",
  );
  await own.context.close();

  const other = await adminPage(browser, baseURL!, admin!);
  await other.page.goto("/admin/conta");
  await expect(
    other.page.getByRole("region", { name: "Verificação em dois passos" }),
  ).toContainText("Ativa");
  await other.context.close();
});

test("a 360 px nada sai do ecrã em A minha conta", async ({ browser, baseURL }) => {
  const { context, page } = await staffPage(browser, baseURL!, editor!, {
    viewport: { width: 360, height: 800 },
  });
  await page.goto("/admin/conta");
  await expect(page.getByRole("heading", { name: "A minha conta", level: 1 })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});
