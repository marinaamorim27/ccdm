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
const activitySlugs: string[] = [];

test.beforeAll(async () => {
  [editor, direcao] = await Promise.all([createStaff("editor"), createStaff("direcao")]);
});

test.afterAll(async () => {
  const admin = adminClient();
  if (activitySlugs.length) await admin.from("activities").delete().in("slug", activitySlugs);
  await admin.from("locations").delete().like("name", `%${tag}%`);
  await Promise.all([removeStaff(editor), removeStaff(direcao)]);
});

async function seedLocation(name: string) {
  const { data, error } = await adminClient()
    .from("locations")
    .insert({ name })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

async function locationExists(id: string) {
  const { data } = await adminClient().from("locations").select("id").eq("id", id);
  return (data ?? []).length === 1;
}

test.describe("locais", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  });

  test("o editor cria e edita um local", async ({ browser, baseURL }) => {
    const name = unique("Campo de teste");
    const { context, page } = await staffPage(browser, baseURL!, editor!);
    await page.goto("/admin/locais/novo");
    await page.getByLabel("Nome").fill(name);
    await page.getByLabel("Ligação para o mapa (opcional)").fill("http://mapa.exemplo");
    await page.getByRole("button", { name: "Criar local" }).click();
    await expect(page.getByText("Use um endereço que comece por https://.")).toBeVisible();
    await expect(page.getByLabel("Nome")).toHaveValue(name);

    await page.getByLabel("Ligação para o mapa (opcional)").fill("https://mapa.exemplo/campo");
    await page.getByRole("button", { name: "Criar local" }).click();
    await expect(page.getByRole("status")).toHaveText("Guardado.");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);

    await page.getByLabel("Morada (opcional)").fill(`Rua do Campo ${tag}`);
    await page.getByRole("button", { name: "Guardar alterações" }).click();
    // A mensagem "Guardado." da criação ainda está à vista: espera pela gravação.
    await expect
      .poll(async () => {
        const { data } = await adminClient().from("locations").select("address").eq("name", name);
        return data?.[0]?.address;
      })
      .toBe(`Rua do Campo ${tag}`);
    await page.goto("/admin/locais");
    await expect(page.getByText(`Rua do Campo ${tag}`)).toBeVisible();
    await context.close();
  });

  test("a direção não consegue eliminar um local em uso", async ({ browser, baseURL }) => {
    const name = unique("Pavilhão em uso");
    const id = await seedLocation(name);
    const slug = `atividade-local-${randomUUID().slice(0, 8)}`;
    activitySlugs.push(slug);
    const activityName = unique("Atividade com local");
    const { error } = await adminClient()
      .from("activities")
      .insert({ slug, name: activityName, category: "desporto", location_id: id });
    if (error) throw error;

    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/locais/${id}`);
    await expect(page.getByRole("link", { name: `Atividade: ${activityName}` })).toBeVisible();
    await page.getByRole("button", { name: "Eliminar" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Eliminar" }).click();
    await expect(dialog.getByRole("alert")).toContainText("Este local está a ser usado em");
    await expect(dialog.getByRole("alert")).toContainText(activityName);
    expect(await locationExists(id)).toBe(true);
    await context.close();
  });

  test("a direção elimina um local sem uso", async ({ browser, baseURL }) => {
    const name = unique("Local sem uso");
    const id = await seedLocation(name);
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/locais/${id}`);
    await page.getByRole("button", { name: "Eliminar" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
    await expect(page).toHaveURL(/\/admin\/locais\?eliminado=1$/);
    await expect(page.getByRole("status")).toHaveText("Local eliminado.");
    expect(await locationExists(id)).toBe(false);
    await context.close();
  });

  test("o editor não vê Eliminar e um envio forçado não apaga o local", async ({
    browser,
    baseURL,
  }) => {
    const target = await seedLocation(unique("Local protegido"));
    const decoy = await seedLocation(unique("Local isco"));

    const editorSession = await staffPage(browser, baseURL!, editor!);
    await editorSession.page.goto(`/admin/locais/${target}`);
    await expect(editorSession.page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(editorSession.page.getByRole("button", { name: "Eliminar" })).toHaveCount(0);

    // A direção prepara a eliminação do isco; o pedido é apanhado antes de
    // chegar ao servidor e trocado para o local protegido.
    const direcaoSession = await staffPage(browser, baseURL!, direcao!);
    await direcaoSession.page.goto(`/admin/locais/${decoy}`);
    await direcaoSession.page.getByRole("button", { name: "Eliminar" }).click();
    const captured = await captureAction(
      direcaoSession.page,
      () =>
        direcaoSession.page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click(),
      (body) => body.replaceAll(decoy, target),
    );
    await replayAction(editorSession.context, captured);

    expect(await locationExists(target)).toBe(true);
    expect(await locationExists(decoy)).toBe(true);

    // Controlo: o mesmo pedido, com a sessão da direção, apaga mesmo.
    await replayAction(direcaoSession.context, captured);
    expect(await locationExists(target)).toBe(false);
    await Promise.all([editorSession.context.close(), direcaoSession.context.close()]);
  });
});

test("a lista de locais cabe num ecrã de 360 px", async ({ browser, baseURL }) => {
  const { context, page } = await staffPage(browser, baseURL!, editor!, {
    viewport: { width: 360, height: 780 },
  });
  await page.goto("/admin/locais/novo");
  await expect(page.getByRole("heading", { name: "Novo local" })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});
