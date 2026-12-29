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
let direcao: StaffUser | undefined;
const tag = randomUUID().slice(0, 8);
const direcaoName = `Direção ${tag}`;

test.beforeAll(async () => {
  [editor, direcao] = await Promise.all([createStaff("editor"), createStaff("direcao")]);
  const { error } = await adminClient()
    .from("profiles")
    .update({ full_name: direcaoName })
    .eq("id", direcao.id);
  if (error) throw error;
});

test.afterAll(async () => {
  await adminClient().from("contact_information").delete().like("label", `%${tag}%`);
  await Promise.all([removeStaff(editor), removeStaff(direcao)]);
});

test("o histórico mostra a alteração de um contacto em português", async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  const label = `Sede ${tag}`;
  const { context, page } = await staffPage(browser, baseURL!, direcao!);
  await page.goto("/admin/contactos");
  const form = page.getByRole("region", { name: "Novo contacto" });
  await page.getByRole("button", { name: "+ Contacto" }).click();
  await form.getByLabel("Tipo").selectOption("address");
  await form.getByLabel("Nome", { exact: true }).fill(label);
  await form.getByLabel("Valor", { exact: true }).fill("Rua A");
  await form.getByRole("button", { name: "Acrescentar" }).click();
  const item = page.getByRole("listitem").filter({ hasText: label });
  await item.getByRole("button", { name: "Editar" }).click();
  await item.getByLabel("Valor", { exact: true }).fill("Rua B");
  await item.getByRole("button", { name: "Guardar alterações" }).click();
  await expect(item.getByText("Rua B", { exact: true })).toBeVisible();

  await page.goto("/admin/historico");
  await page.getByLabel("Pessoa").selectOption({ label: direcaoName });
  await page.getByRole("button", { name: "Filtrar" }).click();
  const entry = page
    .getByRole("listitem")
    .filter({ hasText: `${direcaoName} alterou o contacto «${label}»` });
  await expect(entry).toHaveCount(1);
  await expect(entry.getByRole("link", { name: `o contacto «${label}»` })).toHaveAttribute(
    "href",
    "/admin/contactos",
  );
  await entry.getByText("Ver o que mudou").click();
  await expect(entry.getByText("Valor: Rua A → Rua B")).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: `${direcaoName} criou o contacto «${label}»` }),
  ).toHaveCount(1);

  const main = page.getByRole("main");
  await expect(main).not.toContainText("contact_information");
  await expect(main).not.toContainText("{");

  // O filtro por pessoa mostra só as alterações dessa pessoa.
  const rows = await main.getByRole("listitem").allInnerTexts();
  expect(rows.length).toBeGreaterThanOrEqual(2);
  for (const row of rows) expect(row).toContain(direcaoName);
  await context.close();
});

test("o editor não vê Histórico", async ({ browser, baseURL }) => {
  const { context, page } = await staffPage(browser, baseURL!, editor!);
  await page.goto("/admin");
  await expect(page.getByRole("navigation").getByRole("link", { name: "Histórico" })).toHaveCount(
    0,
  );
  await page.goto("/admin/historico");
  await expect(page.getByText("A sua função não permite aceder a essa página.")).toBeVisible();
  await context.close();
});

test("o histórico cabe num ecrã de 360 px", async ({ browser, baseURL }) => {
  const { context, page } = await staffPage(browser, baseURL!, direcao!, {
    viewport: { width: 360, height: 780 },
  });
  await page.goto("/admin/historico");
  await expect(page.getByRole("heading", { name: "Histórico", level: 1 })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});
