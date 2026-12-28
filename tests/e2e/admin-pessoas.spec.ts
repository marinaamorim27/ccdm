import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { adminClient } from "../support/supabase";
import { captureAction, replayAction } from "./support/actions";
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
const unique = (label: string) => `${label} ${tag}-${randomUUID().slice(0, 4)}`;

test.beforeAll(async () => {
  [editor, direcao] = await Promise.all([createStaff("editor"), createStaff("direcao")]);
});

test.afterAll(async () => {
  await adminClient().from("people").delete().like("name", `%${tag}%`);
  await Promise.all([removeStaff(editor), removeStaff(direcao)]);
});

async function seedPerson(name: string, isPublic = false) {
  const { data, error } = await adminClient()
    .from("people")
    .insert({ name, is_public: isPublic })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

async function personRow(id: string) {
  const { data } = await adminClient()
    .from("people")
    .select("name, is_public")
    .eq("id", id)
    .maybeSingle();
  return data;
}

test.describe("pessoas", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  });

  test("sem autorização a pessoa não aparece em /sobre; com autorização aparece", async ({
    browser,
    baseURL,
  }) => {
    const name = unique("Pessoa da direção");
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/pessoas/nova");
    await page.getByLabel("Nome").fill(name);
    await page.getByRole("button", { name: "Criar pessoa" }).click();
    await expect(page).toHaveURL(/\/admin\/pessoas\?guardado=save$/);
    await page.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    const id = page.url().split("/").pop()!.split("?")[0];

    const { error } = await adminClient()
      .from("board_members")
      .insert({ person_id: id, position: "Vogal", term_label: `Mandato ${tag}` });
    if (error) throw error;

    const site = await context.newPage();
    await site.goto("/sobre");
    await expect(site.getByText(name)).toHaveCount(0);

    await page.reload();
    await expect(page.getByText(`Direção: Vogal (Mandato ${tag})`).first()).toBeVisible();
    await page.getByLabel("Autorizou aparecer no site").check();
    await page.getByRole("button", { name: "Guardar alterações" }).click();
    await expect.poll(async () => (await personRow(id))?.is_public).toBe(true);
    await expect(page).toHaveURL(/\/admin\/pessoas\?guardado=save$/);
    await page.getByRole("link", { name }).click();
    await expect(page.getByLabel("Autorizou aparecer no site")).toBeChecked();

    await site.goto("/sobre");
    await expect(site.getByText(name)).toBeVisible();
    await context.close();
  });

  test("o editor não consegue gravar uma pessoa por envio forçado", async ({
    browser,
    baseURL,
  }) => {
    const targetName = unique("Pessoa protegida");
    const target = await seedPerson(targetName);
    const decoy = await seedPerson(unique("Pessoa isco"));

    const direcaoSession = await staffPage(browser, baseURL!, direcao!);
    await direcaoSession.page.goto(`/admin/pessoas/${decoy}`);
    await direcaoSession.page.getByLabel("Nome").fill(`Alterado ${tag}`);
    const captured = await captureAction(
      direcaoSession.page,
      () => direcaoSession.page.getByRole("button", { name: "Guardar alterações" }).click(),
      (body) => body.replaceAll(decoy, target),
    );

    const editorSession = await staffPage(browser, baseURL!, editor!);
    await replayAction(editorSession.context, captured);
    expect((await personRow(target))?.name).toBe(targetName);

    // Controlo: o mesmo pedido, com a sessão da direção, grava mesmo.
    await replayAction(direcaoSession.context, captured);
    expect((await personRow(target))?.name).toBe(`Alterado ${tag}`);
    await Promise.all([editorSession.context.close(), direcaoSession.context.close()]);
  });

  test("eliminar lista os lugares de onde a pessoa sai", async ({ browser, baseURL }) => {
    const name = unique("Pessoa a eliminar");
    const id = await seedPerson(name);
    await adminClient()
      .from("board_members")
      .insert({ person_id: id, position: "Tesoureira", term_label: `Mandato ${tag}` });

    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/pessoas/${id}`);
    await page.getByRole("button", { name: "Eliminar" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Também sai de:")).toBeVisible();
    await expect(dialog.getByText(`Direção: Tesoureira (Mandato ${tag})`)).toBeVisible();
    await dialog.getByRole("button", { name: "Eliminar" }).click();
    await expect(page).toHaveURL(/\/admin\/pessoas\?eliminada=1$/);
    expect(await personRow(id)).toBeNull();
    const { data } = await adminClient().from("board_members").select("id").eq("person_id", id);
    expect(data).toHaveLength(0);
    await context.close();
  });
});

test("o editor não tem acesso às pessoas", async ({ browser, baseURL }) => {
  const { context, page } = await staffPage(browser, baseURL!, editor!);
  await page.goto("/admin/pessoas");
  await expect(page).toHaveURL(/\/admin\?erro=sem-permissao$/);
  await page.goto("/admin");
  await expect(page.getByRole("link", { name: "Pessoas" })).toHaveCount(0);
  await context.close();
});

test("o formulário de pessoa cabe num ecrã de 360 px", async ({ browser, baseURL }) => {
  const { context, page } = await staffPage(browser, baseURL!, direcao!, {
    viewport: { width: 360, height: 780 },
  });
  await page.goto("/admin/pessoas/nova");
  await expect(page.getByRole("heading", { name: "Nova pessoa" })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});
