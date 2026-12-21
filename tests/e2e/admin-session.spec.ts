import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createTestUser, deleteTestUser, sessionCookies, signIn } from "../support/supabase";

/**
 * Controlo positivo: garante que a proteção do /admin deixa passar uma
 * sessão válida (e que os testes de bloqueio não passam por acaso).
 */
test.describe("Área de gestão — com sessão válida", () => {
  const email = `teste-${randomUUID()}@exemplo.test`;
  const password = `Senha-${randomUUID()}`;
  let userId: string | undefined;

  test.beforeAll(async () => {
    userId = (await createTestUser(email, password)).id;
  });

  test.afterAll(async () => {
    if (userId) await deleteTestUser(userId);
  });

  test("um utilizador autenticado entra no painel", async ({ browser, baseURL }) => {
    const session = await signIn(email, password);
    const context = await browser.newContext();
    const { hostname } = new URL(baseURL!);
    await context.addCookies(
      sessionCookies(session).map((cookie) => ({ ...cookie, domain: hostname, path: "/" })),
    );
    const page = await context.newPage();
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Painel de gestão" })).toBeVisible();
    await expect(page.getByText(`Sessão iniciada como ${email}`)).toBeVisible();
    await context.close();
  });
});
