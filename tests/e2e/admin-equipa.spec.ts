import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { confirmLink, countEmails, waitForEmail } from "../support/mailpit";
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

/** Membro da equipa com nome, para encontrar a sua linha. */
async function namedStaff(label: string) {
  const user = await createStaff("editor");
  const name = `Pessoa ${label} ${tag}-${randomUUID().slice(0, 4)}`;
  await adminClient().from("profiles").update({ full_name: name }).eq("id", user.id);
  return { ...user, name };
}

/** Convite feito diretamente no Auth, com nome no perfil. */
async function seedInvite(label: string) {
  const email = newEmail(label);
  const { data, error } = await adminClient().auth.admin.inviteUserByEmail(email);
  if (error) throw error;
  const name = `Convidada ${label} ${tag}`;
  await adminClient().from("profiles").update({ full_name: name }).eq("id", data.user.id);
  return { id: data.user.id, email, name };
}

async function profile(id: string) {
  const { data } = await adminClient()
    .from("profiles")
    .select("role, is_active")
    .eq("id", id)
    .single();
  return data!;
}

async function login(page: Page, email: string, password: string) {
  await page.goto("/admin/entrar");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Palavra-passe").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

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

  test("mudar a função", async ({ browser, baseURL }) => {
    const person = await namedStaff("Função");
    const { context, page } = await adminPage(browser, baseURL!, admin!);
    await page.goto("/admin/equipa");
    await row(page, person.email)
      .getByRole("combobox", { name: "Função" })
      .selectOption({ label: "Direção" });
    await row(page, person.email).getByRole("button", { name: "Guardar função" }).click();
    await expect(page.getByRole("status")).toContainText("Função alterada.");
    await expect(row(page, person.email)).toContainText("Direção");
    expect((await profile(person.id)).role).toBe("direcao");
    await page.goto("/admin/historico");
    await expect(page.getByText(`mudou a função de «${person.name}»`).first()).toBeVisible();
    await context.close();
    await removeStaff(person);
  });

  test("desativar e reativar", async ({ browser, baseURL }) => {
    const person = await namedStaff("Desativar");
    const own = await staffPage(browser, baseURL!, person);
    await own.page.goto("/admin");
    await expect(own.page).toHaveURL(/\/admin$/);

    const { context, page } = await adminPage(browser, baseURL!, admin!);
    await page.goto("/admin/equipa");
    await row(page, person.email).getByRole("button", { name: "Desativar" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Desativar" }).click();
    await expect(page.getByRole("status")).toContainText("Conta desativada.");
    await expect(row(page, person.email)).toContainText("Desativada");

    await own.page.reload();
    await expect(own.page).toHaveURL(/\/admin\/sem-acesso$/);
    await own.context.close();

    const fresh = await browser.newContext();
    const freshPage = await fresh.newPage();
    await login(freshPage, person.email, person.password);
    await expect(freshPage.locator("[data-form-error]")).toHaveText(
      "Email ou palavra-passe incorretos.",
    );
    await fresh.close();

    await row(page, person.email).getByRole("button", { name: "Reativar" }).click();
    await expect(page.getByRole("status")).toContainText("Conta reativada.");
    await expect(row(page, person.email)).toContainText("Ativa");
    const back = await staffPage(browser, baseURL!, person);
    await back.page.goto("/admin");
    await expect(back.page).toHaveURL(/\/admin$/);
    await back.context.close();

    await page.goto("/admin/historico");
    await expect(page.getByText(`desativou a conta de «${person.name}»`).first()).toBeVisible();
    await expect(page.getByText(`reativou a conta de «${person.name}»`).first()).toBeVisible();
    await context.close();
    await removeStaff(person);
  });

  test("um pedido forjado sobre a própria conta é recusado", async ({ browser, baseURL }) => {
    const person = await namedStaff("Própria");
    const { context, page } = await adminPage(browser, baseURL!, admin!);
    await page.goto("/admin/equipa");
    await row(page, person.email)
      .getByRole("combobox", { name: "Função" })
      .selectOption({ label: "Editor" });
    const action = await captureAction(
      page,
      () => row(page, person.email).getByRole("button", { name: "Guardar função" }).click(),
      (body) => body.replaceAll(person.id, admin!.id),
    );
    await replayAction(context, action);
    expect(await profile(admin!.id)).toEqual({ role: "admin", is_active: true });
    await context.close();
    await removeStaff(person);
  });

  test("reenviar e cancelar um convite", async ({ browser, baseURL }) => {
    const invite = await seedInvite("reenviar");
    await waitForEmail(invite.email, "Convite para a área de gestão");
    const { context, page } = await adminPage(browser, baseURL!, admin!);
    await page.goto("/admin/equipa");
    await row(page, invite.email).getByRole("button", { name: "Reenviar convite" }).click();
    await expect(page.getByRole("status")).toContainText("Convite reenviado.");
    await expect.poll(() => countEmails(invite.email)).toBe(2);

    await row(page, invite.email).getByRole("button", { name: "Cancelar convite" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Cancelar convite" }).click();
    await expect(page.getByRole("status")).toContainText("Convite cancelado.");
    await expect(row(page, invite.email)).toHaveCount(0);
    expect(await authUser(invite.email)).toBeNull();
    await context.close();
  });

  test("cancelar convite não apaga uma conta que não foi convidada (envio forçado)", async ({
    browser,
    baseURL,
  }) => {
    const invite = await seedInvite("isco");
    // Conta criada sem convite (como a primeira conta de administração) e que ainda não entrou.
    const person = await namedStaff("Sem convite");
    const before = await authUser(person.email);
    expect(before?.invited_at ?? null).toBeNull();
    expect(before?.last_sign_in_at ?? null).toBeNull();

    const { context, page } = await adminPage(browser, baseURL!, admin!);
    await page.goto("/admin/equipa");
    await row(page, invite.email).getByRole("button", { name: "Cancelar convite" }).click();
    const action = await captureAction(
      page,
      () => page.getByRole("dialog").getByRole("button", { name: "Cancelar convite" }).click(),
      (body) => body.replaceAll(invite.id, person.id),
    );
    await replayAction(context, action);
    expect(await authUser(person.email)).not.toBeNull();
    await context.close();
    await removeStaff(person);
    await adminClient().auth.admin.deleteUser(invite.id);
  });

  test("desativar forjado pela Direção é recusado", async ({ browser, baseURL }) => {
    const [first, second] = await Promise.all([namedStaff("Alvo A"), namedStaff("Alvo B")]);
    const { context, page } = await adminPage(browser, baseURL!, admin!);
    await page.goto("/admin/equipa");
    await row(page, first.email).getByRole("button", { name: "Desativar" }).click();
    const action = await captureAction(
      page,
      () => page.getByRole("dialog").getByRole("button", { name: "Desativar" }).click(),
      (body) => body.replaceAll(first.id, second.id),
    );

    const other = await staffPage(browser, baseURL!, direcao!);
    await replayAction(other.context, action);
    expect((await profile(second.id)).is_active).toBe(true);
    await other.context.close();

    await replayAction(context, action);
    await expect.poll(async () => (await profile(second.id)).is_active).toBe(false);
    await context.close();
    await Promise.all([removeStaff(first), removeStaff(second)]);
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
