import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createStaff, removeStaff, type StaffUser } from "./support/staff";
import { waitForEmail } from "../support/mailpit";
import { adminClient, signIn } from "../support/supabase";

/**
 * Aviso por email à Direção quando chega uma mensagem pelo formulário. Nos
 * testes o email vai para o Mailpit do Supabase local.
 */
const RUN = randomUUID().slice(0, 8);
let direcao: StaffUser | undefined;

test.beforeAll(async () => {
  direcao = await createStaff("direcao");
  await signIn(direcao.email, direcao.password); // só recebe quem já entrou
});

test.afterAll(async () => {
  await adminClient().from("contact_messages").delete().like("message", `Aviso ${RUN} %`);
  await removeStaff(direcao);
});

test("uma mensagem nova avisa a Direção sem levar os dados de quem escreveu", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Um envio chega para provar o aviso.");
  await page.setExtraHTTPHeaders({ "x-real-ip": `203.0.113.${Math.floor(Math.random() * 250)}` });
  const message = `Aviso ${RUN} texto privado de quem escreveu`;
  await page.goto("/contactos?assunto=socio");
  await page.getByLabel("Nome", { exact: true }).fill(`Pessoa Privada ${RUN}`);
  await page.getByLabel("Email", { exact: true }).fill(`privado-${RUN}@example.com`);
  await page.getByLabel("Mensagem", { exact: true }).fill(message);
  await page.getByLabel(/Autorizo o CCDM/).check();
  await page.getByRole("button", { name: "Enviar mensagem" }).click();
  await expect(page.getByRole("status")).toContainText("Mensagem enviada");

  const { data } = await adminClient()
    .from("contact_messages")
    .select("id")
    .eq("message", message)
    .single();
  const email = await waitForEmail(direcao!.email, "Nova mensagem no site");
  expect(email.Subject).toBe("Nova mensagem no site: Ser sócio");
  expect(email.Text).toContain(`/admin/mensagens/${data!.id}`);
  for (const secret of [RUN, "privado", "Pessoa Privada"]) {
    expect(email.Text).not.toContain(secret);
    expect(email.HTML).not.toContain(secret);
  }
});
