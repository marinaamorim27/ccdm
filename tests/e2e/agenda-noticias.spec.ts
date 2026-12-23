import { expect, test } from "@playwright/test";
import { expectNotFound } from "./support/not-found";

// Depende dos dados de exemplo de supabase/seed.sql.
test.describe("Agenda", () => {
  test("mostra os próximos eventos por ordem e, à parte, os passados", async ({ page }) => {
    await page.goto("/agenda");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Agenda");
    const proximos = page.getByRole("region", { name: "Próximos eventos" });
    const titulos = await proximos.getByRole("heading", { level: 3 }).allTextContents();
    expect(titulos).toEqual([
      "CCDM recebe adversário a confirmar (exemplo)",
      "Ensaio aberto do grupo de teatro (exemplo)",
    ]);
    const passados = page.getByRole("region", { name: "Eventos passados" });
    await expect(passados).toContainText("Torneio de ténis de mesa (exemplo)");
    await expect(page.getByText("Evento em rascunho")).toHaveCount(0);
  });

  test("a página de um evento mostra data, local, atividade e texto", async ({ page }) => {
    await page.goto("/agenda/jogo-exemplo");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "CCDM recebe adversário a confirmar (exemplo)",
    );
    const main = page.getByRole("main");
    await expect(main.locator("time").first()).toContainText("15:00");
    await expect(main).toContainText("Campo de jogos (exemplo)");
    await expect(main.getByRole("link", { name: "Futebol sénior" })).toHaveAttribute(
      "href",
      "/atividades/futebol-senior",
    );
    await expect(main).toContainText("Informação do jogo (exemplo).");
  });

  test("um evento em rascunho mostra a página não encontrada", async ({ page }) => {
    await expectNotFound(page, "/agenda/evento-rascunho");
  });
});

test.describe("Notícias", () => {
  test("lista as notícias publicadas, da mais recente para a mais antiga", async ({ page }) => {
    await page.goto("/noticias");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Notícias");
    // Só as notícias de exemplo: outros testes (painel) podem estar a publicar ao mesmo tempo.
    const titulos = page
      .getByRole("main")
      .getByRole("heading", { level: 2 })
      .filter({ hasText: "(exemplo)" });
    await expect(titulos).toHaveCount(3);
    await expect(titulos.first()).toContainText("propositadamente longo");
    // Pelos títulos de exemplo: outros testes publicam notícias com "agendada" no título.
    await expect(page.getByText("Notícia em rascunho (exemplo)")).toHaveCount(0);
    await expect(page.getByText("Notícia agendada para o futuro (exemplo)")).toHaveCount(0);
  });

  test("uma página para lá do fim diz que não há notícias, sem erro", async ({ page }) => {
    const response = await page.goto("/noticias?pagina=99");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("main")).toContainText("Sem notícias publicadas.");
  });

  test("a notícia mostra o texto formatado e ignora ligações inseguras", async ({ page }) => {
    await page.goto("/noticias/noticia-longa-exemplo");
    const main = page.getByRole("main");
    await expect(
      main.getByRole("heading", { level: 2, name: "Subtítulo (exemplo)" }),
    ).toBeVisible();
    await expect(main.getByRole("listitem")).toHaveText([
      "Primeiro ponto (exemplo)",
      "Segundo ponto (exemplo)",
    ]);
    await expect(main).toContainText("Ligação de teste");
    await expect(main.getByRole("link", { name: "Ligação de teste" })).toHaveCount(0);
    await expect(main.getByRole("img")).toHaveAttribute("alt", /Jogadores do CCDM/);
  });

  test("notícias em rascunho ou agendadas mostram a página não encontrada", async ({ page }) => {
    await expectNotFound(page, "/noticias/noticia-rascunho");
    await expectNotFound(page, "/noticias/noticia-agendada");
  });
});
