import { expect, test } from "@playwright/test";

test.describe("Website público — base técnica", () => {
  test("a página inicial está em português e tem título", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-PT");
    await expect(page).toHaveTitle(/CCDM/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("envia os cabeçalhos de segurança", async ({ request }) => {
    const response = await request.get("/");
    const headers = response.headers();
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("não pode ser indexado fora de produção", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toMatch(/Disallow: \/\s*$/m);
  });

  test("redireciona os endereços do site antigo", async ({ request }) => {
    const index = await request.get("/index.html", { maxRedirects: 0 });
    expect(index.status()).toBe(308);
    expect(index.headers()["location"]).toBe("/");

    const admin = await request.get("/admin.html", { maxRedirects: 0 });
    expect(admin.status()).toBe(308);
    expect(admin.headers()["location"]).toBe("/admin");
  });

  test("mostra uma página 404 em português", async ({ page }) => {
    const response = await page.goto("/pagina-que-nao-existe");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
  });

  test("não tem deslocamento horizontal", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("Área de gestão — acesso sem sessão", () => {
  test("um visitante é enviado para a página de entrada", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/entrar\?next=%2Fadmin$/);
    await expect(page.getByRole("heading", { name: /Entrar/ })).toBeVisible();
    await expect(page.getByText("Painel de gestão")).toHaveCount(0);
  });

  test("subpáginas protegidas guardam o destino", async ({ request }) => {
    const response = await request.get("/admin/noticias?estado=rascunho", { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers()["location"]).toContain(
      "/admin/entrar?next=%2Fadmin%2Fnoticias%3Festado%3Drascunho",
    );
  });

  test("um cookie de sessão falso não dá acesso", async ({ browser, baseURL }) => {
    const context = await browser.newContext();
    const { hostname } = new URL(baseURL!);
    await context.addCookies([
      {
        name: "sb-127-auth-token",
        value: "base64-eyJhY2Nlc3NfdG9rZW4iOiJmYWxzbyJ9",
        domain: hostname,
        path: "/",
      },
    ]);
    const page = await context.newPage();
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/entrar/);
    await context.close();
  });

  test("as páginas de gestão não são indexáveis", async ({ request }) => {
    const response = await request.get("/admin/entrar");
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  });
});
