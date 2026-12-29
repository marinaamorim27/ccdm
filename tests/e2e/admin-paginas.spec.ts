import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { adminClient } from "../support/supabase";
import { captureAction, replayAction } from "./support/actions";
import { expectOnSite } from "./support/site";
import {
  createStaff,
  hasNoHorizontalScroll,
  openMoreOptions,
  removeStaff,
  staffPage,
  type StaffUser,
} from "./support/staff";

let editor: StaffUser | undefined;
let direcao: StaffUser | undefined;
const tag = randomUUID().slice(0, 8);

test.beforeAll(async () => {
  [editor, direcao] = await Promise.all([createStaff("editor"), createStaff("direcao")]);
});

test.afterAll(async () => {
  await Promise.all([removeStaff(editor), removeStaff(direcao)]);
});

async function pageRow(key: string) {
  const { data } = await adminClient()
    .from("pages")
    .select("title, status")
    .eq("key", key)
    .maybeSingle();
  return data;
}

test.describe.serial("página Instalações", () => {
  const text = `Pavilhão de teste ${tag}.`;

  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  });

  test.beforeAll(async () => {
    // Esta página não existe nos dados de exemplo; se ficou de uma execução
    // anterior interrompida, este teste não a pode usar.
    expect(await pageRow("instalacoes")).toBeNull();
  });

  test.afterAll(async () => {
    await adminClient().from("pages").delete().eq("key", "instalacoes").like("title", `%${tag}%`);
  });

  test("a Direção escreve e publica a Instalações e ela aparece em Sobre", async ({
    browser,
    baseURL,
  }) => {
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/paginas");
    const row = page.getByRole("row", { name: /Instalações/ });
    await expect(row.getByText("Ainda não escrita")).toBeVisible();
    await row.getByRole("link", { name: "Instalações" }).click();
    await expect(page.getByRole("heading", { name: "Instalações", level: 1 })).toBeVisible();
    await page.getByLabel("Título", { exact: true }).fill(`Instalações ${tag}`);
    await page.getByRole("textbox", { name: "Texto" }).click();
    await page.keyboard.type(text);
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByRole("status").first()).toHaveText("Publicado.");
    await expect(page).toHaveURL(/\/admin\/paginas\?guardado=publish$/);
    expect((await pageRow("instalacoes"))?.status).toBe("published");

    const site = await context.newPage();
    await expectOnSite(site, "/sobre", () =>
      expect(site.getByRole("region", { name: "Instalações" })).toContainText(text, {
        timeout: 1000,
      }),
    );
    await context.close();
  });

  test("Retirar do site volta a mostrar «em preparação»", async ({ browser, baseURL }) => {
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/paginas/instalacoes");
    await openMoreOptions(page);
    await page.getByRole("button", { name: "Retirar do site" }).click();
    await expect(page.getByRole("status").first()).toHaveText("Retirado do site.");
    expect((await pageRow("instalacoes"))?.status).toBe("draft");

    const site = await context.newPage();
    const region = site.getByRole("region", { name: "Instalações" });
    await expectOnSite(site, "/sobre", () =>
      expect(region).toContainText("Informação em preparação.", { timeout: 1000 }),
    );
    await expect(region).not.toContainText(text);
    await context.close();
  });
});

test("o editor não vê Páginas e o envio forçado é recusado", async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  const original = await pageRow("missao");
  expect(original).not.toBeNull();

  const editorSession = await staffPage(browser, baseURL!, editor!);
  await editorSession.page.goto("/admin");
  await expect(
    editorSession.page.getByRole("navigation").getByRole("link", { name: "Páginas" }),
  ).toHaveCount(0);
  await editorSession.page.goto("/admin/paginas");
  await expect(
    editorSession.page.getByText("A sua função não permite aceder a essa página."),
  ).toBeVisible();

  const direcaoSession = await staffPage(browser, baseURL!, direcao!);
  await direcaoSession.page.goto("/admin/paginas/missao");
  await direcaoSession.page.getByLabel("Título", { exact: true }).fill(`Missão ${tag}`);
  const captured = await captureAction(direcaoSession.page, () =>
    direcaoSession.page.getByRole("button", { name: "Guardar rascunho" }).click(),
  );

  await replayAction(editorSession.context, captured);
  expect((await pageRow("missao"))?.title).toBe(original!.title);

  try {
    await replayAction(direcaoSession.context, captured);
    expect((await pageRow("missao"))?.title).toBe(`Missão ${tag}`);
  } finally {
    await adminClient().from("pages").update({ title: original!.title }).eq("key", "missao");
  }
  await Promise.all([editorSession.context.close(), direcaoSession.context.close()]);
});

test("as páginas cabem num ecrã de 360 px", async ({ browser, baseURL }) => {
  const { context, page } = await staffPage(browser, baseURL!, direcao!, {
    viewport: { width: 360, height: 780 },
  });
  await page.goto("/admin/paginas");
  await expect(page.getByRole("heading", { name: "Páginas", level: 1 })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await page.goto("/admin/paginas/historia");
  await expect(page.getByRole("heading", { name: "História", level: 1 })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});
