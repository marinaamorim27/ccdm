import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { E2E_CRON_SECRET } from "../../playwright.config";
import { adminClient } from "../support/supabase";
import {
  adminPage,
  createAdmin,
  createStaff,
  removeStaff,
  staffPage,
  type StaffUser,
} from "./support/staff";

/**
 * Revisão de segurança (Fase 7): o que se pode provar de fora, como faria um
 * atacante. Corre só num projeto: nada depende da largura.
 */
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Não depende do dispositivo.");
});

let editor: StaffUser | undefined;
let admin: StaffUser | undefined;
test.beforeAll(async ({}, testInfo) => {
  if (testInfo.project.name !== "desktop") return;
  editor = await createStaff("editor");
  admin = await createAdmin();
});
test.afterAll(async () => {
  await removeStaff(editor);
  await removeStaff(admin);
});

test("cabeçalhos de segurança em todas as respostas", async ({ request }) => {
  for (const path of ["/", "/noticias", "/admin/entrar", "/sitemap.xml"]) {
    const response = await request.get(path);
    const headers = response.headers();
    const csp = headers["content-security-policy"] ?? "";
    expect(csp, path).toContain("frame-ancestors 'none'");
    expect(csp, path).toContain("object-src 'none'");
    expect(csp, path).toContain("form-action 'self'");
    expect(csp, path).toContain("base-uri 'self'");
    const scriptSrc =
      csp
        .match(/script-src ([^;]+)/)?.[1]
        .trim()
        .split(/\s+/) ?? [];
    for (const source of scriptSrc)
      expect(["'self'", "'unsafe-inline'", "https://challenges.cloudflare.com"], path).toContain(
        source,
      );
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"], path).toBeTruthy();
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
  const panel = await request.get("/admin/entrar");
  expect(panel.headers()["x-robots-tag"]).toContain("noindex");
});

/** Captura o pedido de uma Server Action (sem o deixar seguir) para o repetir. */
async function captureAction(page: Page, submit: () => Promise<void>) {
  let captured: { url: string; headers: Record<string, string>; body: Buffer } | undefined;
  await page.route("**/*", async (route) => {
    const req = route.request();
    if (req.method() === "POST" && req.headers()["next-action"]) {
      captured = { url: req.url(), headers: req.headers(), body: req.postDataBuffer()! };
      await route.abort();
    } else await route.continue();
  });
  await submit();
  await expect.poll(() => Boolean(captured)).toBe(true);
  await page.unroute("**/*");
  const { cookie: _cookie, ...headers } = captured!.headers;
  return { ...captured!, headers };
}

test("uma Server Action do painel repetida sem sessão não grava nada", async ({
  browser,
  baseURL,
  playwright,
}) => {
  const title = `Ataque sem sessão ${randomUUID().slice(0, 8)}`;
  const { context, page } = await staffPage(browser, baseURL!, editor!);
  await page.goto("/admin/noticias/nova");
  await page.getByLabel("Título").fill(title);
  const action = await captureAction(page, () =>
    page.getByRole("button", { name: "Guardar rascunho" }).click(),
  );
  await context.close();

  const anonymous = await playwright.request.newContext({ baseURL });
  const response = await anonymous.post(action.url, {
    headers: action.headers,
    data: action.body,
    maxRedirects: 0,
  });
  expect(response.status()).toBeLessThan(500);
  await anonymous.dispose();
  const { count } = await adminClient()
    .from("news")
    .select("id", { count: "exact", head: true })
    .eq("title", title);
  expect(count).toBe(0);

  // Controlo: o mesmo pedido, com a sessão do editor, grava. Prova que a
  // repetição é válida e que a recusa acima vem da falta de sessão.
  const { context: editorContext } = await staffPage(browser, baseURL!, editor!);
  await editorContext.request.post(action.url, {
    headers: action.headers,
    data: action.body,
    maxRedirects: 0,
  });
  await editorContext.close();
  const saved = await adminClient().from("news").select("id").eq("title", title);
  expect(saved.data).toHaveLength(1);
  await adminClient().from("news").delete().eq("title", title);
});

test("um editor não consegue usar a ação de convidar do administrador", async ({
  browser,
  baseURL,
}) => {
  const email = `ataque-${randomUUID()}@exemplo.test`;
  const { context, page } = await adminPage(browser, baseURL!, admin!);
  await page.goto("/admin/equipa");
  const form = page.getByRole("region", { name: "Convidar pessoa" });
  await form.getByLabel("Nome").fill("Pessoa Indevida");
  await form.getByLabel("Email").fill(email);
  await form.getByRole("combobox", { name: "Função" }).selectOption("admin");
  const action = await captureAction(page, () =>
    form.getByRole("button", { name: /Convidar|Enviar convite/ }).click(),
  );
  await context.close();

  const { context: editorContext } = await staffPage(browser, baseURL!, editor!);
  const response = await editorContext.request.post(action.url, {
    headers: action.headers,
    data: action.body,
    maxRedirects: 0,
  });
  expect(response.status()).toBeLessThan(500);
  await editorContext.close();

  const findUser = async () => {
    const { data } = await adminClient().auth.admin.listUsers({ page: 1, perPage: 1000 });
    return data.users.find((user) => user.email === email);
  };
  expect(await findUser()).toBeUndefined();

  // Controlo: o mesmo pedido, com a sessão do administrador, cria o convite.
  const { context: adminContext } = await adminPage(browser, baseURL!, admin!);
  await adminContext.request.post(action.url, {
    headers: action.headers,
    data: action.body,
    maxRedirects: 0,
  });
  await adminContext.close();
  const invited = await findUser();
  expect(invited).toBeDefined();
  await adminClient().auth.admin.deleteUser(invited!.id);
});

async function uploadFile(page: Page, file: { name: string; mimeType: string; buffer: Buffer }) {
  await page.goto("/admin/fotografias");
  await page.getByLabel("Escolher ou tirar fotografia").setInputFiles(file);
  await page.getByLabel("Texto alternativo", { exact: true }).fill(`Ficheiro falso ${file.name}`);
  await page.getByRole("button", { name: "Carregar" }).click();
}

test("ficheiros que não são imagens são recusados, mesmo com extensão .jpg", async ({
  browser,
  baseURL,
}) => {
  const { context, page } = await staffPage(browser, baseURL!, editor!);
  await uploadFile(page, {
    name: "falso.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("isto é texto e não uma fotografia"),
  });
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: /não é uma imagem/ })
      .first(),
  ).toBeVisible();

  await uploadFile(page, {
    name: "desenho.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect width="10" height="10"/></svg>',
    ),
  });
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: /não é uma imagem|não foi aceite/ })
      .first(),
  ).toBeVisible();
  await context.close();

  const { count } = await adminClient()
    .from("media")
    .select("id", { count: "exact", head: true })
    .like("alt_text", "Ficheiro falso %");
  expect(count).toBe(0);
});

test("texto rico com código não chega ao HTML público", async ({ page }) => {
  const slug = `xss-${randomUUID().slice(0, 8)}`;
  const body = {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: '<script>alert("xss")</script><img src=x onerror=alert(1)>' },
          {
            type: "text",
            text: "ligação perigosa",
            marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
          },
          {
            type: "text",
            text: "outra",
            marks: [{ type: "link", attrs: { href: "data:text/html,<script>alert(1)</script>" } }],
          },
        ],
      },
      { type: "html", content: [{ type: "text", text: "<iframe src=//evil.example>" }] },
    ],
  };
  const { error } = await adminClient()
    .from("news")
    .insert({
      slug,
      title: "Teste de XSS",
      body,
      status: "published",
      published_at: new Date(Date.now() - 60_000).toISOString(),
    });
  try {
    expect(error).toBeNull();
    let dialogs = 0;
    page.on("dialog", (dialog) => {
      dialogs++;
      void dialog.dismiss();
    });
    await page.goto(`/noticias/${slug}`);
    await expect(page.getByText("ligação perigosa")).toBeVisible();
    const html = await page.content();
    expect(html).not.toContain('<script>alert("xss")');
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("<iframe");
    await expect(page.locator('a[href^="javascript:"], a[href^="data:"]')).toHaveCount(0);
    expect(dialogs).toBe(0);
  } finally {
    await adminClient().from("news").delete().eq("slug", slug);
  }
});

test("as rotas de API: pré-visualização leva à entrada, o pedido diário exige o segredo", async ({
  request,
}) => {
  const response = await request.get("/api/pre-visualizar?tipo=noticia&id=x", {
    maxRedirects: 0,
  });
  expect([302, 303, 307, 308]).toContain(response.status());
  expect(response.headers()["location"]).toContain("/admin/entrar");

  expect((await request.get("/api/manter-ativo")).status()).toBe(401);
  const wrong = await request.get("/api/manter-ativo", {
    headers: { authorization: "Bearer segredo-errado-com-mais-de-trinta-e-dois-caracteres" },
  });
  expect(wrong.status()).toBe(401);
  const ok = await request.get("/api/manter-ativo", {
    headers: { authorization: `Bearer ${E2E_CRON_SECRET}` },
  });
  expect(ok.status()).toBe(200);
  expect(await ok.json()).toEqual({ ok: true });

  expect((await request.get("/api/qualquer-coisa")).status()).toBe(404);
});

test("fora de produção, todas as respostas pedem para não serem indexadas", async ({ request }) => {
  for (const path of ["/", "/noticias", "/sitemap.xml"])
    expect((await request.get(path)).headers()["x-robots-tag"], path).toContain("noindex");
});

test("os mapas do código-fonte não são servidos", async ({ page, request }) => {
  await page.goto("/");
  const scripts = await page
    .locator('script[src^="/_next/static/"]')
    .evaluateAll((els) => els.map((el) => el.getAttribute("src")!));
  expect(scripts.length).toBeGreaterThan(0);
  for (const src of scripts.slice(0, 5)) {
    const map = await request.get(`${src.split("?")[0]}.map`);
    expect(map.status(), src).toBe(404);
  }
});

/** Problemas de CSP que o Chromium regista ao abrir a página (consola de programador). */
async function cspIssues(page: Page, path: string) {
  const cdp = await page.context().newCDPSession(page);
  const issues: string[] = [];
  cdp.on("Audits.issueAdded", ({ issue }) => {
    if (issue.code === "ContentSecurityPolicyIssue")
      issues.push(JSON.stringify(issue.details.contentSecurityPolicyIssueDetails));
  });
  await cdp.send("Audits.enable");
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await cdp.detach();
  return issues;
}

test("as páginas com formulários não violam a CSP", async ({ page, browser, baseURL }) => {
  expect(await cspIssues(page, "/contactos")).toEqual([]);
  expect(await cspIssues(page, "/admin/entrar")).toEqual([]);
  const { context, page: staff } = await staffPage(browser, baseURL!, editor!);
  expect(await cspIssues(staff, "/admin/noticias/nova")).toEqual([]);
  await context.close();
});
