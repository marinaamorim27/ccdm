import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { confirmLink, waitForEmail } from "../support/mailpit";
import { adminClient, createTestUser, deleteTestUser, type TestRole } from "../support/supabase";
import { totp } from "../support/totp";

const created: string[] = [];

test.afterAll(async () => {
  for (const id of created) await deleteTestUser(id);
});

async function newUser(role: TestRole, options: { active?: boolean } = {}) {
  const email = `e2e-${role}-${randomUUID().slice(0, 8)}@exemplo.test`;
  const password = `Macieira-${randomUUID().slice(0, 8)}1`;
  const user = await createTestUser(email, password, { role, ...options });
  created.push(user.id);
  return { email, password, id: user.id };
}

async function login(page: Page, email: string, password: string) {
  await page.goto("/admin/entrar");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Palavra-passe").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

test.describe("Entrada na área de gestão", () => {
  test("palavra-passe errada mostra um erro genérico", async ({ page }) => {
    const user = await newUser("editor");
    await login(page, user.email, "Errada123456");
    await expect(page.locator("[data-form-error]")).toHaveText(
      "Email ou palavra-passe incorretos.",
    );
    await expect(page).toHaveURL(/\/admin\/entrar/);
  });

  test("um email inexistente mostra o mesmo erro (sem revelar contas)", async ({ page }) => {
    await login(page, `ninguem-${randomUUID()}@exemplo.test`, "Qualquer12345");
    await expect(page.locator("[data-form-error]")).toHaveText(
      "Email ou palavra-passe incorretos.",
    );
  });

  test("um editor entra, vê o painel e sai", async ({ page }) => {
    const user = await newUser("editor");
    await login(page, user.email, user.password);
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Painel de gestão" })).toBeVisible();
    await expect(page.getByText(`${user.email} (Editor)`)).toBeVisible();

    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/admin\/entrar$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/entrar\?next=/);
  });

  test("depois de entrar volta à página pedida", async ({ page }) => {
    const user = await newUser("direcao");
    await page.goto("/admin?erro=sem-permissao");
    await expect(page).toHaveURL(/\/admin\/entrar\?next=/);
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Palavra-passe").fill(user.password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/admin\?erro=sem-permissao$/);
  });

  test("o destino ?next= não permite sair do site", async ({ page }) => {
    const user = await newUser("editor");
    await page.goto("/admin/entrar?next=https://exemplo.com/admin");
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Palavra-passe").fill(user.password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/admin$/);
  });

  test("uma conta desativada não entra no painel", async ({ page }) => {
    const user = await newUser("editor", { active: false });
    await login(page, user.email, user.password);
    await expect(page).toHaveURL(/\/admin\/sem-acesso$/);
    await expect(page.getByRole("heading", { name: "Conta sem acesso" })).toBeVisible();
  });
});

test.describe("Verificação em dois passos", () => {
  test("um administrador é obrigado a ativá-la e depois a usá-la", async ({ page, browser }) => {
    const user = await newUser("admin");
    await login(page, user.email, user.password);
    await expect(page).toHaveURL(/\/admin\/seguranca$/);

    await page.getByText("Não consigo ler o código QR").click();
    const secret = (await page.getByTestId("totp-secret").textContent())!.trim();
    await page.getByLabel("Código de verificação").fill(totp(secret));
    await page.getByRole("button", { name: "Ativar" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByText(`${user.email} (Administrador)`)).toBeVisible();

    // Nova sessão noutro browser: pede o código.
    const context = await browser.newContext();
    const other = await context.newPage();
    await login(other, user.email, user.password);
    await expect(other).toHaveURL(/\/admin\/verificacao$/);
    await other.getByLabel("Código de verificação").fill("000000");
    await other.getByRole("button", { name: "Verificar" }).click();
    await expect(other.locator("[data-form-error]")).toContainText("Código incorreto");
    await other.getByLabel("Código de verificação").fill(totp(secret));
    await other.getByRole("button", { name: "Verificar" }).click();
    await expect(other).toHaveURL(/\/admin$/);
    await context.close();
  });

  test("sem o código, o administrador não chega ao painel", async ({ page }) => {
    const user = await newUser("admin");
    await login(page, user.email, user.password);
    await expect(page).toHaveURL(/\/admin\/seguranca$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/seguranca$/);
  });
});

test.describe("Recuperação de palavra-passe e convites", () => {
  test("recuperar a palavra-passe por email", async ({ page, baseURL }) => {
    const user = await newUser("editor");
    await page.goto("/admin/recuperar");
    await page.getByLabel("Email").fill(user.email);
    await page.getByRole("button", { name: "Enviar ligação" }).click();
    await expect(page.getByRole("status")).toContainText("Se existir uma conta");

    const email = await waitForEmail(user.email, "Recuperar a palavra-passe");
    await page.goto(confirmLink(email.HTML, baseURL!));
    await expect(page).toHaveURL(/\/admin\/nova-palavra-passe$/);

    // Comprimento suficiente para passar a validação do browser, mas sem
    // números: tem de ser recusada pela validação da aplicação.
    await page.getByLabel("Nova palavra-passe").fill("sopalavrassemnumeros");
    await page.getByLabel("Repetir a palavra-passe").fill("sopalavrassemnumeros");
    await page.getByRole("button", { name: "Guardar palavra-passe" }).click();
    await expect(page.locator("[data-form-error]")).toContainText("letras e números");

    const newPassword = `Nova-${randomUUID().slice(0, 8)}9`;
    await page.getByLabel("Nova palavra-passe").fill(newPassword);
    await page.getByLabel("Repetir a palavra-passe").fill(newPassword);
    await page.getByRole("button", { name: "Guardar palavra-passe" }).click();
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByRole("button", { name: "Sair" }).click();
    await login(page, user.email, user.password);
    await expect(page.locator("[data-form-error]")).toHaveText(
      "Email ou palavra-passe incorretos.",
    );
    await login(page, user.email, newPassword);
    await expect(page).toHaveURL(/\/admin$/);
  });

  test("pedir recuperação para um email inexistente dá a mesma resposta", async ({ page }) => {
    await page.goto("/admin/recuperar");
    await page.getByLabel("Email").fill(`ninguem-${randomUUID()}@exemplo.test`);
    await page.getByRole("button", { name: "Enviar ligação" }).click();
    await expect(page.getByRole("status")).toContainText("Se existir uma conta");
  });

  test("uma ligação inválida ou reutilizada é recusada", async ({ page }) => {
    await page.goto(
      "/auth/confirm?token_hash=invalido&type=recovery&next=/admin/nova-palavra-passe",
    );
    await expect(page).toHaveURL(/\/admin\/entrar\?erro=ligacao-invalida$/);
    await expect(page.locator("[data-form-error]")).toContainText(
      "A ligação expirou ou já foi usada",
    );
  });

  test("um convite cria a conta com a função escolhida", async ({ page, baseURL }) => {
    const email = `e2e-convite-${randomUUID().slice(0, 8)}@exemplo.test`;
    const { data, error } = await adminClient().auth.admin.inviteUserByEmail(email, {
      data: {},
    });
    expect(error).toBeNull();
    created.push(data.user!.id);
    await adminClient().auth.admin.updateUserById(data.user!.id, {
      app_metadata: { role: "direcao" },
    });
    await adminClient().from("profiles").update({ role: "direcao" }).eq("id", data.user!.id);

    const message = await waitForEmail(email, "Convite para a área de gestão");
    await page.goto(confirmLink(message.HTML, baseURL!));
    await expect(page).toHaveURL(/\/admin\/nova-palavra-passe$/);
    const password = `Convite-${randomUUID().slice(0, 8)}7`;
    await page.getByLabel("Nova palavra-passe").fill(password);
    await page.getByLabel("Repetir a palavra-passe").fill(password);
    await page.getByRole("button", { name: "Guardar palavra-passe" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByText(`${email} (Direção)`)).toBeVisible();
  });

  test("o registo público está desativado", async () => {
    const { createClient } = await import("@supabase/supabase-js");
    const client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    );
    const { error } = await client.auth.signUp({
      email: `intruso-${randomUUID()}@exemplo.test`,
      password: "Intruso123456",
    });
    expect(error?.code).toBe("signup_disabled");
  });
});
