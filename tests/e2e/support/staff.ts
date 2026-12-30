import { randomUUID } from "node:crypto";
import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { createClient, type Session } from "@supabase/supabase-js";
import { totp } from "../../support/totp";
import {
  createTestUser,
  supabaseUrl,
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

/** Cria um administrador (a verificação em dois passos é ativada ao abrir a sessão). */
export async function createAdmin(): Promise<StaffUser> {
  const email = `painel-admin-${randomUUID()}@exemplo.test`;
  const password = `Senha-${randomUUID()}`;
  const user = await createTestUser(email, password, { role: "admin" });
  return { id: user.id, email, password, name: email };
}

/**
 * Entra como administrador, ativa o TOTP (só na primeira vez) e eleva a sessão
 * para aal2, como pede o painel a quem é administrador.
 */
async function adminSession(user: StaffUser): Promise<Session> {
  const client = createClient(supabaseUrl(), process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await client.auth.signInWithPassword({
    email: user.email,
    password: user.password,
  });
  if (error) throw error;
  let secret = totpSecrets.get(user.id);
  let factorId: string;
  if (!secret) {
    const { data, error: enrollError } = await client.auth.mfa.enroll({ factorType: "totp" });
    if (enrollError) throw enrollError;
    secret = data.totp.secret;
    factorId = data.id;
    totpSecrets.set(user.id, secret);
    totpFactors.set(user.id, factorId);
  } else {
    factorId = totpFactors.get(user.id)!;
  }
  const { error: verifyError } = await client.auth.mfa.challengeAndVerify({
    factorId,
    code: totp(secret),
  });
  if (verifyError) throw verifyError;
  const { data } = await client.auth.getSession();
  if (!data.session) throw new Error("Sem sessão aal2");
  return data.session;
}

const totpSecrets = new Map<string, string>();
const totpFactors = new Map<string, string>();

/** Abre um contexto do browser com a sessão aal2 de um administrador. */
export async function adminPage(
  browser: Browser,
  baseURL: string,
  user: StaffUser,
  options: Parameters<Browser["newContext"]>[0] = {},
): Promise<{ context: BrowserContext; page: Page }> {
  const session = await adminSession(user);
  return sessionContext(browser, baseURL, session, options);
}

async function sessionContext(
  browser: Browser,
  baseURL: string,
  session: Session,
  options: Parameters<Browser["newContext"]>[0],
) {
  const context = await browser.newContext(options);
  const { hostname } = new URL(baseURL);
  await context.addCookies(
    sessionCookies(session).map((cookie) => ({ ...cookie, domain: hostname, path: "/" })),
  );
  return { context, page: await context.newPage() };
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

/** Abre "Mais opções" na página de edição (resumo, endereço, agendar, retirar, eliminar). */
export async function openMoreOptions(page: Page): Promise<void> {
  const details = page.locator("details").filter({ hasText: "Mais opções", visible: true });
  // Um clique enquanto a página ainda se compõe pode perder-se: confirma-se que abriu.
  await expect(async () => {
    if ((await details.getAttribute("open")) === null) await details.locator("summary").click();
    await expect(details).toHaveAttribute("open", { timeout: 500 });
  }).toPass({ timeout: 10_000 });
}
