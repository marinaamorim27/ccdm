import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { replyMailto } from "@/lib/admin/messages/rules";
import { SUBJECTS } from "@/lib/contact/schema";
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
  await adminClient().from("contact_messages").delete().like("name", `%${tag}%`);
  await Promise.all([removeStaff(editor), removeStaff(direcao)]);
});

async function seedMessage(name: string) {
  const email = `${randomUUID().slice(0, 8)}@exemplo.pt`;
  const { data, error } = await adminClient()
    .from("contact_messages")
    .insert({
      name,
      email,
      subject: "socio",
      message: `Gostava de saber como me posso tornar sócio. ${tag}`,
      consent_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) throw error;
  return { id: data.id, email };
}

async function messageRow(id: string) {
  const { data } = await adminClient()
    .from("contact_messages")
    .select("status, handled_by")
    .eq("id", id)
    .maybeSingle();
  return data;
}

function inboxRow(page: Page, name: string) {
  return page.getByRole("listitem").filter({ hasText: name });
}

test.describe("mensagens", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  });

  test("a caixa de entrada mostra a nova mensagem e abri-la marca como lida", async ({
    browser,
    baseURL,
  }) => {
    const name = unique("Ana");
    const { id } = await seedMessage(name);
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/mensagens");
    await expect(inboxRow(page, name)).toContainText("Nova");
    await expect(inboxRow(page, name)).toContainText("Ser sócio");
    await inboxRow(page, name).getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
    // O Next guarda a página anterior escondida: conta só o que está à vista.
    await expect(
      page.getByText("Gostava de saber como me posso tornar sócio.").filter({ visible: true }),
    ).toBeVisible();
    await expect(
      page
        .getByText("As mensagens são eliminadas automaticamente 12 meses depois de chegarem.")
        .filter({ visible: true }),
    ).toBeVisible();
    await expect.poll(async () => (await messageRow(id))?.status).toBe("lido");
    await page.goto("/admin/mensagens");
    await expect(inboxRow(page, name)).toContainText("Lida");
    await context.close();
  });

  test("ver a caixa de entrada não marca as mensagens como lidas", async ({ browser, baseURL }) => {
    const name = unique("Bruno");
    const { id } = await seedMessage(name);
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/mensagens");
    await expect(inboxRow(page, name).getByRole("link", { name })).toBeVisible();
    await page.waitForTimeout(2000);
    expect((await messageRow(id))?.status).toBe("novo");
    await context.close();
  });

  test("Responder por email abre o email com o assunto", async ({ browser, baseURL }) => {
    const name = unique("Carla");
    const { id, email } = await seedMessage(name);
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/mensagens/${id}`);
    await expect(page.getByRole("link", { name: "Responder por email" })).toHaveAttribute(
      "href",
      replyMailto(email, SUBJECTS.socio),
    );
    await context.close();
  });

  test("Arquivar tira a mensagem da caixa por omissão", async ({ browser, baseURL }) => {
    const name = unique("Duarte");
    const { id } = await seedMessage(name);
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/mensagens/${id}`);
    await page.getByRole("button", { name: "Arquivar" }).click();
    await expect(page.getByText("Arquivada", { exact: true })).toBeVisible();
    expect(await messageRow(id)).toEqual({ status: "arquivado", handled_by: direcao!.id });

    await page.goto("/admin/mensagens");
    await expect(page.getByRole("heading", { name: "Mensagens", level: 1 })).toBeVisible();
    await expect(inboxRow(page, name)).toHaveCount(0);
    await page.getByLabel("Estado").selectOption("arquivado");
    await page.getByRole("button", { name: "Filtrar" }).click();
    await expect(inboxRow(page, name)).toContainText("Arquivada");

    await inboxRow(page, name).getByRole("link", { name }).click();
    // Marcar como nova volta à caixa de entrada: ficar na mensagem voltaria a
    // marcá-la como lida.
    await page.getByRole("button", { name: "Marcar como nova" }).click();
    await expect(page).toHaveURL(/\/admin\/mensagens\?nova=1$/);
    await expect(page.getByRole("status")).toHaveText("Mensagem marcada como nova.");
    await expect(inboxRow(page, name)).toContainText("Nova");
    await page.waitForTimeout(1000);
    expect(await messageRow(id)).toEqual({ status: "novo", handled_by: null });
    await context.close();
  });

  test("Eliminar apaga a mensagem", async ({ browser, baseURL }) => {
    const name = unique("Eva");
    const { id } = await seedMessage(name);
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto(`/admin/mensagens/${id}`);
    await page.getByRole("button", { name: "Eliminar" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
    await expect(page).toHaveURL(/\/admin\/mensagens\?eliminada=1$/);
    expect(await messageRow(id)).toBeNull();
    await context.close();
  });

  test("o editor não vê Mensagens e o envio forçado é recusado", async ({ browser, baseURL }) => {
    const name = unique("Filipe");
    const { id } = await seedMessage(name);
    const editorSession = await staffPage(browser, baseURL!, editor!);
    await editorSession.page.goto("/admin");
    await expect(
      editorSession.page.getByRole("navigation").getByRole("link", { name: "Mensagens" }),
    ).toHaveCount(0);
    await expect(editorSession.page.getByText(/mensage(m|ns) nova/)).toHaveCount(0);
    await editorSession.page.goto(`/admin/mensagens/${id}`);
    await expect(
      editorSession.page.getByText("A sua função não permite aceder a essa página."),
    ).toBeVisible();

    const direcaoSession = await staffPage(browser, baseURL!, direcao!);
    await direcaoSession.page.goto(`/admin/mensagens/${id}`);
    await expect.poll(async () => (await messageRow(id))?.status).toBe("lido");
    const captured = await captureAction(direcaoSession.page, () =>
      direcaoSession.page.getByRole("button", { name: "Arquivar" }).click(),
    );

    await replayAction(editorSession.context, captured);
    expect((await messageRow(id))?.status).toBe("lido");
    await replayAction(direcaoSession.context, captured);
    expect((await messageRow(id))?.status).toBe("arquivado");
    await Promise.all([editorSession.context.close(), direcaoSession.context.close()]);
  });

  test("o início do painel mostra as mensagens novas à Direção", async ({ browser, baseURL }) => {
    await seedMessage(unique("Gil"));
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin");
    await page.getByRole("link", { name: /^\d+ mensage(m|ns) nova(s)?$/ }).click();
    await expect(page).toHaveURL(/\/admin\/mensagens\?estado=novo$/);
    await context.close();
  });
});

test("as mensagens cabem num ecrã de 360 px", async ({ browser, baseURL }) => {
  const { id } = await seedMessage(unique("Helena"));
  const { context, page } = await staffPage(browser, baseURL!, direcao!, {
    viewport: { width: 360, height: 780 },
  });
  await page.goto("/admin/mensagens");
  await expect(page.getByRole("heading", { name: "Mensagens", level: 1 })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await page.goto(`/admin/mensagens/${id}`);
  await expect(page.getByRole("link", { name: "Responder por email" })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});
