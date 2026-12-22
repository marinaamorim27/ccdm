import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { adminClient } from "../support/supabase";

/**
 * Formulário de contacto. O servidor de testes corre com CONTACT_MIN_SECONDS=0
 * (só permitido em desenvolvimento local); o tempo mínimo é testado à parte
 * (tests/unit/contact-token.test.ts). Cada teste usa um IP diferente para que
 * o limite de mensagens por hora não dependa da ordem dos testes.
 */
let counter = 0;
async function useFreshIp(page: Page) {
  counter += 1;
  const ip = `198.51.${Math.floor(Math.random() * 250)}.${(Date.now() + counter) % 250}`;
  await page.setExtraHTTPHeaders({ "x-real-ip": ip });
  return ip;
}

// Cada processo de testes marca as suas mensagens, para que a limpeza de um não
// apague as mensagens de outro que ainda está a contar o limite por hora.
const RUN = randomUUID().slice(0, 8);

function uniqueMessage(label: string) {
  return `Mensagem de teste ${RUN} ${label} ${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function fillForm(page: Page, message: string, { consent = true } = {}) {
  await page.getByLabel("Nome", { exact: true }).fill("Pessoa de Teste");
  await page.getByLabel("Email", { exact: true }).fill("teste@example.com");
  await page.getByLabel("Mensagem", { exact: true }).fill(message);
  if (consent) await page.getByLabel(/Autorizo o CCDM/).check();
}

async function savedCount(message: string) {
  const { count, error } = await adminClient()
    .from("contact_messages")
    .select("id", { count: "exact", head: true })
    .eq("message", message);
  if (error) throw error;
  return count ?? 0;
}

// As mensagens enviadas nos testes não ficam na base de dados.
test.afterAll(async () => {
  await adminClient()
    .from("contact_messages")
    .delete()
    .like("message", `Mensagem de teste ${RUN} %`);
});

test.describe("Contactos", () => {
  test("mostra os contactos publicados e pré-seleciona Ser sócio", async ({ page }) => {
    await page.goto("/contactos?assunto=socio");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contactos");
    await expect(
      page.getByRole("main").getByRole("link", { name: "email@exemplo.pt" }),
    ).toHaveAttribute("href", "mailto:email@exemplo.pt");
    await expect(page.getByLabel("Assunto", { exact: true })).toHaveValue("socio");
    await expect(page.getByLabel("Assunto", { exact: true }).locator("option:checked")).toHaveText(
      "Ser sócio",
    );
  });

  test("o botão Pedir adesão da página inicial leva ao formulário de sócio", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Pedir adesão" }).click();
    await expect(page).toHaveURL(/\/contactos\?assunto=socio$/);
    await expect(page.getByLabel("Assunto", { exact: true })).toHaveValue("socio");
  });
});

test.describe("Envio de mensagens", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Grava dados: corre só num projeto.");
  });

  test("uma mensagem válida é gravada sem guardar o IP em claro", async ({ page }) => {
    const ip = await useFreshIp(page);
    const message = uniqueMessage("válida");
    await page.goto("/contactos");
    await fillForm(page, message);
    await page.getByRole("button", { name: "Enviar mensagem" }).click();
    await expect(page.getByRole("status")).toContainText("Mensagem enviada");

    const { data, error } = await adminClient()
      .from("contact_messages")
      .select("name, email, subject, ip_hash, consent_at, status")
      .eq("message", message)
      .single();
    expect(error).toBeNull();
    expect(data).toMatchObject({ name: "Pessoa de Teste", subject: "geral", status: "novo" });
    expect(data!.consent_at).toBeTruthy();
    expect(data!.ip_hash).not.toContain(ip);
  });

  test("sem consentimento mostra o erro, mantém o texto e não grava", async ({ page }) => {
    await useFreshIp(page);
    const message = uniqueMessage("sem consentimento");
    await page.goto("/contactos");
    await fillForm(page, message, { consent: false });
    await page.getByRole("button", { name: "Enviar mensagem" }).click();
    await expect(page.locator("[data-form-error]")).toContainText("Reveja os campos");
    await expect(page.getByText(/autorize o tratamento dos dados/)).toBeVisible();
    await expect(page.getByLabel("Mensagem", { exact: true })).toHaveValue(message);
    expect(await savedCount(message)).toBe(0);
  });

  test("o campo armadilha preenchido não grava (resposta igual para não ajudar robôs)", async ({
    page,
  }) => {
    await useFreshIp(page);
    const message = uniqueMessage("armadilha");
    await page.goto("/contactos");
    await fillForm(page, message);
    await page.locator('input[name="website"]').evaluate((el: HTMLInputElement) => {
      el.value = "http://spam.example";
    });
    await page.getByRole("button", { name: "Enviar mensagem" }).click();
    await expect(page.getByRole("status")).toContainText("Mensagem enviada");
    expect(await savedCount(message)).toBe(0);
  });

  test("um código de tempo alterado é recusado", async ({ page }) => {
    await useFreshIp(page);
    const message = uniqueMessage("código alterado");
    await page.goto("/contactos");
    await fillForm(page, message);
    await page.locator('input[name="inicio"]').evaluate((el: HTMLInputElement) => {
      el.value = `1.${"A".repeat(43)}`;
    });
    await page.getByRole("button", { name: "Enviar mensagem" }).click();
    await expect(page.locator("[data-form-error]")).toContainText("O formulário expirou");
    expect(await savedCount(message)).toBe(0);
  });

  test("à quarta mensagem na mesma hora, a partir da mesma ligação, recusa", async ({ page }) => {
    await useFreshIp(page);
    for (let i = 1; i <= 3; i++) {
      await page.goto("/contactos");
      await fillForm(page, uniqueMessage(`limite ${i}`));
      await page.getByRole("button", { name: "Enviar mensagem" }).click();
      await expect(page.getByRole("status")).toContainText("Mensagem enviada");
    }
    const message = uniqueMessage("limite 4");
    await page.goto("/contactos");
    await fillForm(page, message);
    await page.getByRole("button", { name: "Enviar mensagem" }).click();
    await expect(page.locator("[data-form-error]")).toContainText("várias mensagens");
    expect(await savedCount(message)).toBe(0);
  });
});
