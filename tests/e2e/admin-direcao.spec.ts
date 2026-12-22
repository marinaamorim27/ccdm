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

let direcao: StaffUser | undefined;
const tag = randomUUID().slice(0, 8);
const term = `Mandato ${tag}`;
const ana = `Ana ${tag}`;
const rui = `Rui ${tag}`;
const personIds: Record<string, string> = {};

test.beforeAll(async () => {
  direcao = await createStaff("direcao");
  const { data, error } = await adminClient()
    .from("people")
    .insert([
      { name: ana, is_public: true },
      { name: rui, is_public: true },
    ])
    .select("id, name");
  if (error) throw error;
  for (const row of data) personIds[row.name] = row.id;
});

test.afterAll(async () => {
  await adminClient().from("people").delete().like("name", `%${tag}%`);
  await removeStaff(direcao);
});

/** Linha de um membro (o nome também aparece nas listas de pessoas dos formulários). */
function memberItem(page: Page, name: string) {
  return page
    .getByRole("region", { name: term })
    .getByRole("listitem")
    .filter({ has: page.getByRole("button", { name: `Subir «${name}»` }) });
}

/** Posição de cada nome no texto da página «Sobre». */
async function aboutOrder(page: Page, names: string[]) {
  await page.goto("/sobre");
  const text = await page.locator("main").innerText();
  return names.map((name) => text.indexOf(name));
}

async function addMember(page: Page, name: string, position: string) {
  await page.getByRole("button", { name: "Abrir" }).click();
  await page.getByLabel("Pessoa").first().selectOption({ label: name });
  await page.locator("#novo-cargo").fill(position);
  await page.locator("#novo-mandato").fill(term);
  await page.getByRole("button", { name: "Acrescentar" }).click();
  await expect(page.getByRole("status")).toHaveText("Membro acrescentado.");
}

test.describe.serial("direção", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  });

  test("acrescenta dois membros e aparecem em /sobre por ordem", async ({ browser, baseURL }) => {
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/direcao");
    await addMember(page, ana, "Presidente");
    await addMember(page, rui, "Tesoureiro");
    const section = page.getByRole("region", { name: term });
    await expect(section.getByRole("button", { name: `Subir «${ana}»` })).toBeDisabled();
    await expect(section.getByRole("button", { name: `Descer «${rui}»` })).toBeDisabled();

    const [first, second] = await aboutOrder(await context.newPage(), [ana, rui]);
    expect(first).toBeGreaterThan(-1);
    expect(second).toBeGreaterThan(first);
    await context.close();
  });

  test("Descer no primeiro troca a ordem no painel e em /sobre", async ({ browser, baseURL }) => {
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/direcao");
    const section = page.getByRole("region", { name: term });
    await section.getByRole("button", { name: `Descer «${ana}»` }).click();
    await expect(section.getByRole("button", { name: `Subir «${rui}»` })).toBeDisabled();
    const [anaAt, ruiAt] = await aboutOrder(await context.newPage(), [ana, rui]);
    expect(ruiAt).toBeLessThan(anaAt);
    await context.close();
  });

  test("editar o cargo atualiza /sobre", async ({ browser, baseURL }) => {
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/direcao");
    const item = memberItem(page, ana);
    await item.getByRole("button", { name: "Editar" }).click();
    await item.getByLabel("Cargo").fill(`Vice-presidente ${tag}`);
    await item.getByRole("button", { name: "Guardar alterações" }).click();
    await expect(item.getByRole("status")).toHaveText("Guardado.");
    const about = await context.newPage();
    await about.goto("/sobre");
    await expect(about.getByText(`Vice-presidente ${tag}`)).toBeVisible();
    await context.close();
  });

  test("eliminar um membro tira-o de /sobre e a pessoa continua registada", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/direcao");
    const item = memberItem(page, rui);
    await item.getByRole("button", { name: "Editar" }).click();
    await item.getByRole("button", { name: "Eliminar" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
    await expect(page.getByRole("status")).toHaveText("Membro retirado da direção.");
    const about = await context.newPage();
    await about.goto("/sobre");
    await expect(about.getByText(rui)).toHaveCount(0);
    const { data } = await adminClient().from("people").select("id").eq("id", personIds[rui]);
    expect(data).toHaveLength(1);
    await context.close();
  });
});

test("a página da direção cabe num ecrã de 360 px", async ({ browser, baseURL }) => {
  const { context, page } = await staffPage(browser, baseURL!, direcao!, {
    viewport: { width: 360, height: 780 },
  });
  await page.goto("/admin/direcao");
  await expect(page.getByRole("heading", { name: "Direção", level: 1 })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});
