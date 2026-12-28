import { randomInt, randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { adminClient } from "../support/supabase";
import { clickAndSave, captureAction, replayAction } from "./support/actions";
import {
  createStaff,
  hasNoHorizontalScroll,
  removeStaff,
  staffPage,
  type StaffUser,
} from "./support/staff";

let editor: StaffUser | undefined;
let direcao: StaffUser | undefined;
const tag = randomUUID().slice(0, 8);
const unique = (label: string) => `${label} ${tag}-${randomUUID().slice(0, 4)}`;
const phone = () => `+351 9${randomInt(10, 99)} ${randomInt(100, 999)} ${randomInt(100, 999)}`;

test.beforeAll(async () => {
  [editor, direcao] = await Promise.all([createStaff("editor"), createStaff("direcao")]);
});

test.afterAll(async () => {
  await adminClient().from("contact_information").delete().like("label", `%${tag}%`);
  await Promise.all([removeStaff(editor), removeStaff(direcao)]);
});

async function seedContact(label: string, sortOrder: number) {
  const { data, error } = await adminClient()
    .from("contact_information")
    .insert({ kind: "address", label, value: `Rua ${label}`, sort_order: sortOrder })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

async function contactRows(label: string) {
  const { data } = await adminClient()
    .from("contact_information")
    .select("kind, value, url, is_public")
    .eq("label", label);
  return data ?? [];
}

async function newContactForm(page: Page) {
  const form = page.getByRole("region", { name: "Novo contacto" });
  await form.getByRole("button", { name: "Abrir" }).click();
  return form;
}

test.describe("contactos", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  });

  test("a Direção cria um telefone e ele aparece em Contactos com ligação", async ({
    browser,
    baseURL,
  }) => {
    const label = unique("Telefone");
    const value = phone();
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/contactos");
    const form = await newContactForm(page);
    await form.getByLabel("Tipo").selectOption("phone");
    await form.getByLabel("Nome", { exact: true }).fill(label);
    await form.getByLabel("Valor", { exact: true }).fill(value);
    await form.getByRole("button", { name: "Acrescentar" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: label })).toBeVisible();
    expect(await contactRows(label)).toEqual([
      { kind: "phone", value, url: `tel:${value.replaceAll(" ", "")}`, is_public: true },
    ]);

    const site = await context.newPage();
    await site.goto("/contactos");
    const club = site.getByRole("region", { name: "Contactos do clube" });
    await expect(club.getByRole("link", { name: value })).toHaveAttribute(
      "href",
      `tel:${value.replaceAll(" ", "")}`,
    );
    await context.close();
  });

  test("Subir põe o contacto antes do anterior, no painel e no site", async ({
    browser,
    baseURL,
  }) => {
    const first = unique("Primeiro");
    const second = unique("Segundo");
    await seedContact(first, 900_000);
    await seedContact(second, 900_010);
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/contactos");
    await clickAndSave(page, page.getByRole("button", { name: `Subir «${second}»` }));
    // Outros testes acrescentam contactos ao mesmo tempo: espera pela nova ordem.
    await expect
      .poll(async () => {
        const labels = await page.getByRole("listitem").allInnerTexts();
        const index = (label: string) => labels.findIndex((text) => text.includes(label));
        return index(second) < index(first);
      })
      .toBe(true);

    const site = await context.newPage();
    await site.goto("/contactos");
    const terms = await site
      .getByRole("region", { name: "Contactos do clube" })
      .locator("dt")
      .allInnerTexts();
    expect(terms.indexOf(second)).toBeGreaterThanOrEqual(0);
    expect(terms.indexOf(second)).toBeLessThan(terms.indexOf(first));
    await context.close();
  });

  test("esconder do site faz desaparecer o contacto", async ({ browser, baseURL }) => {
    const label = unique("Sede");
    await seedContact(label, 900_020);
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/contactos");
    const item = page.getByRole("listitem").filter({ hasText: label });
    await item.getByRole("button", { name: "Editar" }).click();
    await item.getByLabel("Mostrar no site").uncheck();
    await item.getByRole("button", { name: "Guardar alterações" }).click();
    await expect(item.getByText("Escondido do site")).toBeVisible();
    expect((await contactRows(label))[0]?.is_public).toBe(false);

    const site = await context.newPage();
    await site.goto("/contactos");
    await expect(site.getByText(label)).toHaveCount(0);
    await context.close();
  });

  test("um telefone com letras é recusado e o texto fica", async ({ browser, baseURL }) => {
    const label = unique("Telefone errado");
    const { context, page } = await staffPage(browser, baseURL!, direcao!);
    await page.goto("/admin/contactos");
    const form = await newContactForm(page);
    await form.getByLabel("Tipo").selectOption("phone");
    await form.getByLabel("Nome", { exact: true }).fill(label);
    await form.getByLabel("Valor", { exact: true }).fill("253 000 000 (sede)");
    await form.getByRole("button", { name: "Acrescentar" }).click();
    await expect(
      form.getByText("Escreva só algarismos e espaços, com + no início se for internacional."),
    ).toBeVisible();
    await expect(form.getByLabel("Valor", { exact: true })).toHaveValue("253 000 000 (sede)");
    expect(await contactRows(label)).toEqual([]);
    await context.close();
  });

  test("o editor não vê Contactos e o envio forçado é recusado", async ({ browser, baseURL }) => {
    const label = unique("Forçado");
    const editorSession = await staffPage(browser, baseURL!, editor!);
    await editorSession.page.goto("/admin");
    await expect(
      editorSession.page.getByRole("navigation").getByRole("link", { name: "Contactos" }),
    ).toHaveCount(0);
    await editorSession.page.goto("/admin/contactos");
    await expect(
      editorSession.page.getByText("A sua função não permite aceder a essa página."),
    ).toBeVisible();

    const direcaoSession = await staffPage(browser, baseURL!, direcao!);
    await direcaoSession.page.goto("/admin/contactos");
    const form = await newContactForm(direcaoSession.page);
    await form.getByLabel("Tipo").selectOption("address");
    await form.getByLabel("Nome", { exact: true }).fill(label);
    await form.getByLabel("Valor", { exact: true }).fill("Rua de teste");
    const captured = await captureAction(direcaoSession.page, () =>
      form.getByRole("button", { name: "Acrescentar" }).click(),
    );

    await replayAction(editorSession.context, captured);
    expect(await contactRows(label)).toEqual([]);
    await replayAction(direcaoSession.context, captured);
    expect(await contactRows(label)).toHaveLength(1);
    await Promise.all([editorSession.context.close(), direcaoSession.context.close()]);
  });
});

test("gravar um contacto não parte as páginas públicas com endereço próprio", async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  // O rodapé de todas as páginas mostra os contactos: gravar um contacto obriga
  // o site a gerar de novo cada página, incluindo as de atividades, eventos,
  // notícias e álbuns.
  const { context, page } = await staffPage(browser, baseURL!, direcao!);
  await page.goto("/admin/contactos");
  const form = await newContactForm(page);
  await form.getByLabel("Tipo").selectOption("address");
  await form.getByLabel("Nome", { exact: true }).fill(unique("Rodapé"));
  await form.getByLabel("Valor", { exact: true }).fill("Rua do rodapé");
  await form.getByRole("button", { name: "Acrescentar" }).click();
  await expect(page.locator("[data-aviso]")).toHaveText("Contacto acrescentado.");

  const site = await context.newPage();
  for (const path of [
    "/atividades/futebol-senior",
    "/agenda/jogo-exemplo",
    "/noticias/noticia-longa-exemplo",
    "/galeria/treinos-exemplo",
  ]) {
    const response = await site.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(site.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await context.close();
});

test("os contactos cabem num ecrã de 360 px", async ({ browser, baseURL }) => {
  const { context, page } = await staffPage(browser, baseURL!, direcao!, {
    viewport: { width: 360, height: 780 },
  });
  await page.goto("/admin/contactos");
  await expect(page.getByRole("heading", { name: "Contactos", level: 1 })).toBeVisible();
  expect(await hasNoHorizontalScroll(page)).toBe(true);
  await context.close();
});
