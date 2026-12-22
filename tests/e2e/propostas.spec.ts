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

for (const path of ["/propostas/a", "/propostas/a2", "/propostas/b"]) {
  test.describe(`Proposta ${path}`, () => {
    test("tem as secções pela ordem combinada", async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      const sections = await page.getByRole("heading", { level: 2 }).allTextContents();
      expect(sections.map((text) => text.trim())).toEqual([
        "Atividades",
        "Agenda",
        "Notícias",
        "Ser sócio",
        "Contactos",
      ]);
    });

    test("uma atividade planeada nunca aparece como em funcionamento", async ({ page }) => {
      await page.goto(path);
      const atletismo = page.getByRole("listitem").filter({
        has: page.getByRole("heading", { name: "Atletismo" }),
      });
      await expect(atletismo).toContainText("Planeada");
      await expect(atletismo).not.toContainText("Em funcionamento");
    });

    test("não transborda na horizontal e todas as imagens têm texto alternativo", async ({
      page,
    }) => {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      for (const img of await page.locator("img").all()) {
        const alt = await img.getAttribute("alt");
        const decorative = (await img.getAttribute("aria-hidden")) === "true" || alt === "";
        if (!decorative) expect(alt?.trim().length).toBeGreaterThan(0);
        else expect(alt).toBe("");
      }
    });
  });
}
