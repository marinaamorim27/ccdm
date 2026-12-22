import { randomUUID } from "node:crypto";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import {
  createTestUser,
  deleteTestUser,
  sessionCookies,
  signIn,
  type TestRole,
} from "../../support/supabase";

export type StaffUser = { id: string; email: string; password: string; name: string };

/** Cria um membro da equipa com a função pedida (sem verificação em dois passos). */
export async function createStaff(role: Exclude<TestRole, "admin"> = "editor"): Promise<StaffUser> {
  const email = `painel-${randomUUID()}@exemplo.test`;
  const password = `Senha-${randomUUID()}`;
  const user = await createTestUser(email, password, { role });
  return { id: user.id, email, password, name: email };
}

export async function removeStaff(user: StaffUser | undefined) {
  if (user) await deleteTestUser(user.id);
}

/** Abre um contexto do browser com a sessão desse membro da equipa. */
export async function staffPage(
  browser: Browser,
  baseURL: string,
  user: StaffUser,
  options: Parameters<Browser["newContext"]>[0] = {},
): Promise<{ context: BrowserContext; page: Page }> {
  const session = await signIn(user.email, user.password);
  const context = await browser.newContext(options);
  const { hostname } = new URL(baseURL);
  await context.addCookies(
    sessionCookies(session).map((cookie) => ({ ...cookie, domain: hostname, path: "/" })),
  );
  return { context, page: await context.newPage() };
}

/** Verdadeiro quando a página não tem deslocação horizontal. */
export async function hasNoHorizontalScroll(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
  );
}
