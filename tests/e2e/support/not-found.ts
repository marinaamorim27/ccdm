import { expect, type Page } from "@playwright/test";

/**
 * Conteúdo inexistente ou por publicar. Com Cache Components, um endereço que
 * não foi gerado no build começa a ser enviado antes da verificação, por isso
 * pode responder 200 (documentado pelo Next): o que importa é mostrar a página
 * "não encontrada" e pedir aos motores de busca para não a indexarem.
 */
export async function expectNotFound(page: Page, path: string) {
  const response = await page.goto(path);
  expect([200, 404]).toContain(response?.status());
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Página não encontrada");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
}
