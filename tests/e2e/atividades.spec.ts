import { expect, test } from "@playwright/test";
import { expectNotFound } from "./support/not-found";

// Depende dos dados de exemplo de supabase/seed.sql.
test.describe("Atividades", () => {
  test("a lista mostra só as atividades publicadas, com o estado de cada uma", async ({ page }) => {
    await page.goto("/atividades");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Atividades");
    const items = page.getByRole("main").getByRole("listitem");
    // Outros testes podem publicar atividades ao mesmo tempo: confirma as do seed, não o total.
    for (const name of ["Futebol sénior", "Ténis de mesa", "Teatro", "Atletismo"])
      await expect(items.filter({ has: page.getByRole("heading", { name }) })).toHaveCount(1);
    await expect(page.getByText("Futsal")).toHaveCount(0);
    const atletismo = items.filter({ has: page.getByRole("heading", { name: "Atletismo" }) });
    await expect(atletismo).toContainText("Planeada");
    await expect(atletismo).not.toContainText("Em funcionamento");
  });

  test("a página de uma atividade mostra o texto e os separadores com conteúdo", async ({
    page,
  }) => {
    await page.goto("/atividades/futebol-senior");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Futebol sénior");
    await expect(page.getByRole("main")).toContainText("Em funcionamento");
    await expect(page.getByRole("tab")).toHaveText([
      "Sobre",
      "Jogadores",
      "Agenda",
      "Notícias",
      "Equipas",
      "Responsáveis",
      "Horários",
    ]);
    await expect(page.getByRole("tabpanel", { name: "Sobre" })).toContainText(
      "Texto de apresentação da equipa",
    );
    const openTab = async (name: string) => {
      await page.getByRole("tab", { name }).click();
      return page.getByRole("tabpanel", { name });
    };
    const horarios = await openTab("Horários");
    await expect(horarios).toContainText("Terça-feira");
    await expect(horarios).toContainText("20:00");
    await expect(horarios).toContainText("21:30");
    await expect(horarios).not.toContainText("Sábado");
    await expect(await openTab("Equipas")).toContainText("Seniores (exemplo)");
    await expect(await openTab("Responsáveis")).toContainText("Responsável público (exemplo)");
    await expect(page.getByRole("main")).not.toContainText("Responsável privado");
    await expect(await openTab("Jogadores")).toContainText("Jogador autorizado (exemplo)");
    await expect(page.getByRole("main")).not.toContainText("Jogador sem autorização");
    // A agenda desta atividade não repete o nome dela nem mostra eventos de outras.
    const agenda = await openTab("Agenda");
    await expect(agenda).toContainText("CCDM recebe adversário");
    await expect(agenda).not.toContainText("Futebol sénior");
    await expect(agenda).not.toContainText("Ensaio aberto");
    await expect(page).toHaveTitle(/Futebol sénior/);
  });

  test("uma atividade planeada diz que ainda não está em funcionamento", async ({ page }) => {
    await page.goto("/atividades/atletismo");
    await expect(page.getByRole("main")).toContainText("Planeada");
    await expect(page.getByRole("main")).not.toContainText("Em funcionamento");
    // Sem conteúdo, os separadores não aparecem.
    await expect(page.getByRole("tab")).toHaveText(["Sobre"]);
  });

  test("os separadores funcionam com o teclado e ficam no endereço", async ({ page }) => {
    await page.goto("/atividades/futebol-senior");
    await page.getByRole("tab", { name: "Sobre" }).focus();
    await page.keyboard.press("ArrowRight");
    const jogadores = page.getByRole("tab", { name: "Jogadores" });
    await expect(jogadores).toBeFocused();
    await expect(jogadores).toHaveAttribute("aria-selected", "true");
    await expect(page).toHaveURL(/#jogadores$/);
    await page.reload();
    await expect(page.getByRole("tabpanel", { name: "Jogadores" })).toBeVisible();
    await expect(page.getByRole("tabpanel", { name: "Sobre" })).toBeHidden();
  });

  test("sem JavaScript, o conteúdo dos separadores aparece todo", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/atividades/futebol-senior");
    await expect(page.getByText("Texto de apresentação da equipa")).toBeVisible();
    await expect(page.getByText("Jogador autorizado (exemplo)")).toBeVisible();
    await context.close();
  });

  test("o menu do topo leva a cada atividade", async ({ page }, testInfo) => {
    await page.goto("/");
    if (testInfo.project.name === "telemovel") {
      await page.getByRole("button", { name: "Menu" }).click();
    } else {
      const button = page.getByRole("button", { name: "Ver as atividades" });
      await button.focus();
      await page.keyboard.press("Enter");
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Escape");
      await expect(button).toHaveAttribute("aria-expanded", "false");
      await page.keyboard.press("Enter");
    }
    const menu = page.getByRole("navigation", { name: "Principal" });
    await expect(menu.getByRole("link", { name: "Futsal" })).toHaveCount(0);
    await menu.getByRole("link", { name: "Teatro" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Teatro");
  });

  test("rascunhos e endereços inexistentes mostram a página não encontrada", async ({ page }) => {
    await expectNotFound(page, "/atividades/futsal-exemplo");
    await expectNotFound(page, "/atividades/nao-existe");
    await expect(page.getByText("Futsal")).toHaveCount(0);
  });
});
