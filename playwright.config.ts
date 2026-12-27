import { loadEnvConfig } from "@next/env";
import { defineConfig, devices } from "@playwright/test";

// Mesmas variáveis que o Next.js (.env.local) para os utilitários de teste.
loadEnvConfig(process.cwd());

const PORT = Number(process.env.E2E_PORT ?? 3100);
/** Segredo do pedido diário só para os testes locais (não é usado em nenhum alojamento). */
export const E2E_CRON_SECRET = "segredo-de-teste-local-do-pedido-diario-ccdm";

const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

/**
 * Testes end-to-end contra o build de produção (`next build` + `next start`).
 * Requer o Supabase local a correr (`npm run db:start`) e o .env.local preenchido.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "off",
    locale: "pt-PT",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /fumo\.spec\.ts/ },
    { name: "telemovel", use: { ...devices["Pixel 7"] }, testIgnore: /fumo\.spec\.ts/ },
    // Só leitura, para o endereço real: npm run test:fumo (ver docs/12).
    // Se o ambiente sair para a internet por um proxy, os pedidos HTTP do Playwright também o usam.
    {
      name: "fumo",
      use: {
        ...devices["Desktop Chrome"],
        proxy: process.env.HTTPS_PROXY
          ? { server: process.env.HTTPS_PROXY, bypass: process.env.NO_PROXY }
          : undefined,
      },
      testMatch: /fumo\.spec\.ts/,
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: process.env.E2E_SKIP_BUILD
          ? `npm run start -- -p ${PORT}`
          : `npm run build && npm run start -- -p ${PORT}`,
        url: baseURL,
        // Só em desenvolvimento local: os testes não esperam o tempo mínimo do formulário.
        env: { CONTACT_MIN_SECONDS: "0", CRON_SECRET: E2E_CRON_SECRET },
        timeout: 240_000,
        reuseExistingServer: !process.env.CI,
      },
});
