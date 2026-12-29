import { expect, type Page } from "@playwright/test";

/**
 * Abre uma página do site até mostrar o que se acabou de gravar. Se alguém
 * estava a gerar a página nesse instante, ela só fica certa uns segundos depois
 * (ver src/lib/admin/cache.ts); mais do que isso é um erro.
 */
export async function expectOnSite(
  page: Page,
  path: string,
  check: () => Promise<void>,
): Promise<void> {
  await expect(async () => {
    await page.goto(path);
    await check();
  }).toPass({ timeout: 10_000, intervals: [500] });
}
