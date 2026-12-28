import { expect, test } from "@playwright/test";
import { expectNotFound } from "./support/not-found";

/**
 * Site público. Depende dos dados de exemplo de supabase/seed.sql (só no
 * Supabase local): tudo o que aparece vem da base de dados.
 */
test.describe("Página inicial", () => {
  test("o destaque é o próximo evento publicado e as secções seguem a ordem combinada", async ({
    page,
  }) => {
    await page.goto("/");
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveCount(1);
    await expect(h1).toHaveText("CCDM recebe adversário a confirmar (exemplo)");
    const sections = await page.getByRole("heading", { level: 2 }).allTextContents();
    expect(sections.map((text) => text.trim())).toEqual([
      "Atividades",
      "Agenda",
      "Notícias",
      "Ser sócio",
      "Contactos",
    ]);
  });

  test("uma atividade planeada nunca aparece como em funcionamento; rascunhos não aparecem", async ({
    page,
  }) => {
    await page.goto("/");
    const atletismo = page.getByRole("listitem").filter({
      has: page.getByRole("heading", { name: "Atletismo" }),
    });
    await expect(atletismo).toContainText("Planeada");
    await expect(atletismo).not.toContainText("Em funcionamento");
    await expect(page.getByText("Futsal")).toHaveCount(0);
    await expect(page.getByText("rascunho", { exact: false })).toHaveCount(0);
  });

  test("não transborda na horizontal e todas as imagens têm texto alternativo", async ({
    page,
  }) => {
    await page.goto("/");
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

  test("o cabeçalho continua visível no topo ao percorrer a página", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    const header = page.getByRole("banner");
    await expect(header).toBeInViewport({ ratio: 1 });
    expect((await header.boundingBox())!.y).toBe(0);
  });

  test("as propostas visuais já não existem", async ({ page }) => {
    await expectNotFound(page, "/propostas");
  });
});

test.describe("Menu no telemóvel", () => {
  test("abre com o teclado e fecha com Escape, devolvendo o foco", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "telemovel", "Só existe abaixo da largura de tablet.");
    await page.goto("/");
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
