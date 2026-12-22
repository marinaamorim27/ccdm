import { expect, test } from "@playwright/test";

/**
 * Estabilidade do layout (CLS) nas páginas que chegam em streaming.
 *
 * A primeira parte da resposta traz o que está fora do Suspense e o texto de
 * espera; o resto chega uns milissegundos depois. Se o browser pintar nesse
 * intervalo e o rodapé estiver à vista, ele salta quando o conteúdo chega
 * (o Lighthouse mediu CLS 0,31 em /noticias). Sem JavaScript, o browser fica
 * exatamente nesse estado: o rodapé tem de estar abaixo do ecrã.
 */
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "telemovel", "Mede-se no ecrã do telemóvel.");
});

test.describe("sem JavaScript (o estado antes do streaming)", () => {
  test.use({ javaScriptEnabled: false });

  for (const path of ["/noticias", "/contactos"]) {
    test(`${path}: enquanto o conteúdo chega, o rodapé fica abaixo do ecrã`, async ({ page }) => {
      await page.goto(path);
      const viewport = page.viewportSize()!;
      const footer = await page.locator("body > div > footer").boundingBox();
      expect(footer!.y).toBeGreaterThanOrEqual(viewport.height);
    });
  }
});

/**
 * O Zod (validação de formulários, ~30 KB comprimido) só deve ser descarregado
 * nas páginas com formulários. "jitless" é uma opção que só existe no código dele.
 */
test("a página inicial não descarrega a biblioteca de validação", async ({ page, request }) => {
  await page.goto("/");
  const scripts = await page
    .locator('script[src^="/_next/static/"]')
    .evaluateAll((els) => els.map((el) => el.getAttribute("src")!));
  expect(scripts.length).toBeGreaterThan(0);
  for (const src of scripts)
    expect((await (await request.get(src)).text()).includes("jitless"), src).toBe(false);
});
