import { expect, test } from "@playwright/test";

/**
 * Testes de fumo para o endereço real (Vercel), sem contas nem acesso à base
 * de dados: só pedidos GET, nada é escrito.
 *
 *   E2E_BASE_URL=https://… npm run test:fumo                       (etapa A)
 *   E2E_BASE_URL=https://ccdm.pt FUMO_ESPERA_INDEXACAO=1 npm run test:fumo   (etapa B)
 */
const ESPERA_INDEXACAO = process.env.FUMO_ESPERA_INDEXACAO === "1";

const PAGINAS = [
  "/",
  "/noticias",
  "/agenda",
  "/atividades",
  "/galeria",
  "/sobre",
  "/contactos",
  "/privacidade",
];

test("as páginas públicas abrem, com título", async ({ page }) => {
  for (const path of PAGINAS) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator("h1").first(), path).toBeVisible();
  }
});

test("cabeçalhos de segurança", async ({ request }) => {
  for (const path of ["/", "/contactos", "/admin/entrar"]) {
    const headers = (await request.get(path)).headers();
    const csp = headers["content-security-policy"] ?? "";
    expect(csp, path).toContain("frame-ancestors 'none'");
    expect(csp, path).toContain("object-src 'none'");
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
});

test("o painel pede sessão e o pedido diário pede o segredo", async ({ request }) => {
  const panel = await request.get("/admin", { maxRedirects: 0 });
  expect([302, 303, 307, 308]).toContain(panel.status());
  expect(panel.headers()["location"]).toContain("/admin/entrar");
  expect((await request.get("/api/manter-ativo")).status()).toBe(401);
});

test("indexação de acordo com a etapa", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const home = (await request.get("/")).headers()["x-robots-tag"] ?? "";

  if (ESPERA_INDEXACAO) {
    expect(robots).toMatch(/Allow: \/\s/);
    expect(robots).toContain("Sitemap:");
    expect(home).not.toContain("noindex");
  } else {
    expect(robots).toMatch(/Disallow: \/\s*$/m);
    expect(robots).not.toMatch(/Allow: \//);
    expect(home).toContain("noindex");
  }
});
