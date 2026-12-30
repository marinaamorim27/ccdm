import { expect, test } from "@playwright/test";
import { expectNotFound } from "./support/not-found";

// Depende dos dados de exemplo de supabase/seed.sql.
test.describe("Galeria", () => {
  test("lista os álbuns publicados", async ({ page }) => {
    await page.goto("/galeria");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Galeria");
    await expect(page.getByRole("link", { name: /Treinos e jogos \(exemplo\)/ })).toHaveAttribute(
      "href",
      "/galeria/treinos-exemplo",
    );
  });

  test("um álbum mostra as fotografias por ordem, todas com texto alternativo", async ({
    page,
  }) => {
    await page.goto("/galeria/treinos-exemplo");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Treinos e jogos (exemplo)");
    const fotos = page.getByRole("main").getByRole("listitem").getByRole("img");
    await expect(fotos).toHaveCount(3);
    for (const foto of await fotos.all()) {
      expect((await foto.getAttribute("alt"))?.trim().length).toBeGreaterThan(0);
    }
    await expect(fotos.first()).toHaveAttribute("alt", /número 22/);
  });

  test("um álbum inexistente mostra a página não encontrada", async ({ page }) => {
    await expectNotFound(page, "/galeria/nao-existe");
  });
});

test.describe("Sobre", () => {
  test("mostra só o que está publicado e marca o resto como em preparação", async ({ page }) => {
    await page.goto("/sobre");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sobre o CCDM");
    const historia = page.getByRole("region", { name: "História" });
    await expect(historia).toContainText("Texto da história do clube");
    await expect(page.getByRole("region", { name: "Missão" })).toContainText(
      "Informação em preparação.",
    );
    await expect(page.getByRole("region", { name: "Instalações" })).toContainText(
      "Informação em preparação.",
    );
    const direcao = page.getByRole("region", { name: "Direção" });
    await expect(direcao).toContainText("Membro público (exemplo)");
    await expect(direcao).toContainText("Presidente (exemplo)");
    await expect(direcao).not.toContainText("Membro privado");
  });
});

test.describe("Privacidade", () => {
  test("sem a página publicada, diz que está em preparação", async ({ page }) => {
    await page.goto("/privacidade");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Política de privacidade");
    await expect(page.getByRole("main")).toContainText("Informação em preparação.");
  });
});
