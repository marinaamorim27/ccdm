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

const DELETE_DENIED = "Só pode eliminar conteúdos que criou.";

let editor: StaffUser | undefined;
let editor2: StaffUser | undefined;
let direcao: StaffUser | undefined;
const tag = randomUUID().slice(0, 8);
const unique = (label: string) => `${label} ${tag}-${randomUUID().slice(0, 4)}`;

test.beforeAll(async () => {
  [editor, editor2, direcao] = await Promise.all([
    createStaff("editor"),
    createStaff("editor"),
    createStaff("direcao"),
  ]);
});

test.afterAll(async () => {
  await adminClient().from("galleries").delete().like("title", `%${tag}%`);
  await Promise.all([removeStaff(editor), removeStaff(editor2), removeStaff(direcao)]);
});

async function seedGallery(title: string, createdBy: string) {
  const { data, error } = await adminClient()
    .from("galleries")
    .insert({ title, slug: `teste-${randomUUID().slice(0, 12)}`, created_by: createdBy })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

test.describe("galerias", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  });

  test("o editor cria uma galeria e publicar sem fotografias é recusado", async ({
    browser,
    baseURL,
  }) => {
    const title = unique("Festa de Natal");
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto("/admin/galerias");
    await page.getByRole("link", { name: "Nova galeria" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Nova galeria" })).toBeVisible();
    await page.getByLabel("Título", { exact: true }).fill(title);
    await page.getByRole("button", { name: "Criar galeria" }).click();
    await expect(page).toHaveURL(/\/admin\/galerias\/[0-9a-f-]{36}/);
    await expect(page.getByText("Rascunho").first()).toBeVisible();

    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(
      page.getByText("Acrescente pelo menos uma fotografia antes de publicar."),
    ).toBeVisible();
    const { data } = await adminClient().from("galleries").select("status").eq("title", title);
    expect(data).toEqual([{ status: "draft" }]);
    await context.close();
  });

  test("o editor não elimina a galeria de outra pessoa (envio forçado)", async ({
    browser,
    baseURL,
  }) => {
    const target = await seedGallery(unique("Alvo"), editor2!.id);
    const decoy = await seedGallery(unique("Isco"), editor2!.id);

    const direcaoSession = await staffPage(browser, baseURL!, direcao!);
    await direcaoSession.page.goto(`/admin/galerias/${decoy}`);
    await direcaoSession.page.getByRole("button", { name: "Eliminar" }).click();
    const captured = await captureAction(
      direcaoSession.page,
      () =>
        direcaoSession.page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click(),
      (body) => body.replaceAll(decoy, target),
    );

    const editorSession = await staffPage(browser, baseURL!, editor!);
    await editorSession.page.goto(`/admin/galerias/${target}`);
    await expect(editorSession.page.getByRole("button", { name: "Eliminar" })).toHaveCount(0);
    const response = await replayAction(editorSession.context, captured);
    expect(await response.text()).toContain(DELETE_DENIED);
    const exists = async () =>
      (await adminClient().from("galleries").select("id").eq("id", target)).data?.length;
    expect(await exists()).toBe(1);

    await replayAction(direcaoSession.context, captured);
    expect(await exists()).toBe(0);
    await Promise.all([editorSession.context.close(), direcaoSession.context.close()]);
  });
});

test("a 360 px a lista e a nova galeria não têm deslocação horizontal", async ({
  browser,
  baseURL,
}) => {
  const { context, page } = await staffPage(browser, baseURL!, editor!, {
    viewport: { width: 360, height: 780 },
  });
  for (const path of ["/admin/galerias", "/admin/galerias/nova"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await hasNoHorizontalScroll(page)).toBe(true);
  }
  await context.close();
});
