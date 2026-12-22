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

  test("a página de uma atividade mostra horários, equipa, responsáveis e texto", async ({
    page,
  }) => {
    await page.goto("/atividades/futebol-senior");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Futebol sénior");
    await expect(page.getByRole("main")).toContainText("Em funcionamento");
    const horarios = page.getByRole("region", { name: "Horários" });
    await expect(horarios).toContainText("Terça-feira");
    await expect(horarios).toContainText("20:00");
    await expect(horarios).toContainText("21:30");
    await expect(horarios).not.toContainText("Sábado");
    await expect(page.getByRole("main")).toContainText("Seniores (exemplo)");
    await expect(page.getByRole("main")).toContainText("Responsável público (exemplo)");
    await expect(page.getByRole("main")).not.toContainText("Responsável privado");
    await expect(page.getByRole("main")).toContainText("Texto de apresentação da equipa");
    await expect(page).toHaveTitle(/Futebol sénior/);
  });

  test("uma atividade planeada diz que ainda não está em funcionamento", async ({ page }) => {
    await page.goto("/atividades/atletismo");
    await expect(page.getByRole("main")).toContainText("Planeada");
    await expect(page.getByRole("main")).not.toContainText("Em funcionamento");
    await expect(page.getByRole("region", { name: "Horários" })).toContainText(
      "Sem horários publicados.",
    );
  });

  test("rascunhos e endereços inexistentes mostram a página não encontrada", async ({ page }) => {
    await expectNotFound(page, "/atividades/futsal-exemplo");
    await expectNotFound(page, "/atividades/nao-existe");
    await expect(page.getByText("Futsal")).toHaveCount(0);
  });
});
