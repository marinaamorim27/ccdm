import { expect, test } from "@playwright/test";

/**
 * Propostas visuais da página inicial (Fase 3). Usam conteúdos de exemplo,
 * por isso nunca podem ser indexadas nem confundidas com o site publicado.
 */
test.describe("Propostas da página inicial", () => {
  test("o índice não é indexado e avisa que é um exemplo", async ({ page }) => {
    const response = await page.goto("/propostas");
    expect(response?.status()).toBe(200);
    expect(response?.headers()["x-robots-tag"]).toContain("noindex");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.getByRole("note")).toContainText("Exemplo");
    await expect(page.getByRole("link", { name: /Proposta A/ })).toHaveAttribute(
      "href",
      "/propostas/a",
    );
    await expect(page.getByRole("link", { name: /Proposta B/ })).toHaveAttribute(
      "href",
      "/propostas/b",
    );
  });
});
