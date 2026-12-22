import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { confirmLink, waitForEmail } from "../support/mailpit";
import { adminClient, deleteTestUser } from "../support/supabase";
import { captureAction, replayAction } from "./support/actions";
import {
  adminPage,
  createAdmin,
  createStaff,
  hasNoHorizontalScroll,
  removeStaff,
  staffPage,
  type StaffUser,
} from "./support/staff";

let admin: StaffUser | undefined;
let editor: StaffUser | undefined;
let direcao: StaffUser | undefined;
const tag = randomUUID().slice(0, 8);
const newEmail = (label: string) =>
  `equipa-${label}-${tag}-${randomUUID().slice(0, 4)}@exemplo.test`;

/** Procura uma conta do Auth pelo email (as contas de teste são poucas). */
async function authUser(email: string) {
  for (let page = 1; ; page++) {
    const { data } = await adminClient().auth.admin.listUsers({ page, perPage: 200 });
    const found = data.users.find((user) => user.email === email);
    if (found) return found;
    if (data.users.length < 200) return null;
  }
}

test.beforeAll(async () => {
  [admin, editor, direcao] = await Promise.all([
    createAdmin(),
    createStaff("editor"),
    createStaff("direcao"),
  ]);
});

test.afterAll(async () => {
  for (let page = 1; ; page++) {
    const { data } = await adminClient().auth.admin.listUsers({ page, perPage: 200 });
    for (const user of data.users)
      if (user.email?.includes(`-${tag}-`)) await deleteTestUser(user.id);
    if (data.users.length < 200) break;
  }
  await Promise.all([removeStaff(admin), removeStaff(editor), removeStaff(direcao)]);
});

function inviteForm(page: Page) {
  return page.getByRole("region", { name: "Convidar pessoa" });
}

function row(page: Page, email: string) {
  return page.getByRole("listitem").filter({ hasText: email });
}

async function fillInvite(page: Page, name: string, email: string, role: string) {
  const form = inviteForm(page);
  await form.getByLabel("Nome").fill(name);
  await form.getByLabel("Email").fill(email);
  await form.getByLabel("Função").selectOption({ label: role });
}

test.describe("equipa", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  });

  test("um administrador convida uma pessoa e ela entra com a função escolhida", async ({
    browser,
    baseURL,
  }) => {
    const email = newEmail("convite");
    const { context, page } = await adminPage(browser, baseURL!, admin!);
    await page.goto("/admin/equipa");
    await fillInvite(page, "Pessoa Convidada", email, "Direção");
    await inviteForm(page).getByRole("button", { name: "Enviar convite" }).click();
    await expect(page.getByRole("status")).toContainText(`Convite enviado para ${email}.`);
    await expect(row(page, email)).toContainText("Convite pendente");
    await expect(row(page, email)).toContainText("Direção");

    const message = await waitForEmail(email, "Convite para a área de gestão");
    const guest = await browser.newContext();
    const guestPage = await guest.newPage();
    await guestPage.goto(confirmLink(message.HTML, baseURL!));
    await expect(guestPage).toHaveURL(/\/admin\/nova-palavra-passe$/);
    const password = `Convite-${randomUUID().slice(0, 8)}7`;
    await guestPage.getByLabel("Nova palavra-passe").fill(password);
    await guestPage.getByLabel("Repetir a palavra-passe").fill(password);
    await guestPage.getByRole("button", { name: "Guardar palavra-passe" }).click();
    await expect(guestPage).toHaveURL(/\/admin$/);
    await expect(guestPage.getByText("Pessoa Convidada")).toBeVisible();
    await expect(guestPage.getByText("Direção", { exact: true }).first()).toBeVisible();
    await guest.close();

    await page.goto("/admin/equipa");
    await expect(row(page, email)).toContainText("Ativa");
    await context.close();
  });

  test("um email já existente é recusado", async ({ browser, baseURL }) => {
    const { context, page } = await adminPage(browser, baseURL!, admin!);
    await page.goto("/admin/equipa");
    await fillInvite(page, "Nome Repetido", `  ${editor!.email.toUpperCase()} `, "Editor");
    await inviteForm(page).getByRole("button", { name: "Enviar convite" }).click();
    await expect(inviteForm(page)).toContainText("Já existe uma conta com este email.");
    await expect(inviteForm(page).getByLabel("Nome")).toHaveValue("Nome Repetido");
    await expect(waitForEmail(editor!.email, "Convite", 3_000)).rejects.toThrow();
    await context.close();
  });

  test("um convite forjado pela Direção é recusado", async ({ browser, baseURL }) => {
    const first = newEmail("forjado-a");
    const second = newEmail("forjado-b");
    const { context, page } = await adminPage(browser, baseURL!, admin!);
    await page.goto("/admin/equipa");
    await fillInvite(page, "Pessoa Forjada", first, "Editor");
    const action = await captureAction(
      page,
      () => inviteForm(page).getByRole("button", { name: "Enviar convite" }).click(),
      (body) => body.replaceAll(first, second),
    );

    const other = await staffPage(browser, baseURL!, direcao!);
    await replayAction(other.context, action);
    expect(await authUser(second)).toBeNull();
    await other.context.close();

    await replayAction(context, action);
    await expect.poll(async () => (await authUser(second)) !== null).toBe(true);
    await context.close();
  });

  test("a própria linha não tem ações", async ({ browser, baseURL }) => {
    const { context, page } = await adminPage(browser, baseURL!, admin!);
    await page.goto("/admin/equipa");
    const own = row(page, admin!.email);
    await expect(own).toContainText("(a sua conta)");
    await expect(own.getByRole("button")).toHaveCount(0);
    await context.close();
  });
});

test("a Direção e o editor não entram na Equipa", async ({ browser, baseURL }) => {
  for (const user of [editor!, direcao!]) {
    const { context, page } = await staffPage(browser, baseURL!, user);
    await page.goto("/admin/equipa");
    await expect(page).toHaveURL(/\/admin\?erro=sem-permissao$/);
    await expect(page.getByRole("navigation").getByRole("link", { name: "Equipa" })).toHaveCount(0);
    await context.close();
  }
});

test("a 360 px nada sai do ecrã na Equipa", async ({ browser, baseURL }) => {
  const { context, page } = await adminPage(browser, baseURL!, admin!, {
    viewport: { width: 360, height: 800 },
  });
  await page.goto("/admin/equipa");
  await expect(page.getByRole("heading", { name: "Equipa", level: 1 })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});
