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

test.describe("Menu no telemóvel", () => {
  test("abre com o teclado e fecha com Escape, devolvendo o foco", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "telemovel", "Só existe abaixo da largura de tablet.");
    await page.goto("/propostas/a");
    const button = page.getByRole("button", { name: "Menu" });
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    const menu = page.locator(`#${await button.getAttribute("aria-controls")}`);
    await expect(menu.getByRole("link", { name: "Agenda" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(menu.getByRole("link", { name: "Agenda" })).toBeHidden();
    await expect(button).toBeFocused();
  });
});
