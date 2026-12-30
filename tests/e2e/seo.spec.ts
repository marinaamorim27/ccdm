import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { adminClient } from "../support/supabase";

const tag = randomUUID().slice(0, 8);
const published = `seo-publicada-${tag}`;
const draft = `seo-rascunho-${tag}`;

test.beforeAll(async () => {
  const past = new Date(Date.now() - 60_000).toISOString();
  const { error } = await adminClient()
    .from("news")
    .insert([
      {
        slug: published,
        title: `Notícia SEO ${tag}`,
        excerpt: "Resumo para a partilha.",
        seo_description: "Descrição para os motores de pesquisa.",
        status: "published",
        published_at: past,
      },
      {
        slug: draft,
        title: `Rascunho SEO ${tag}`,
        excerpt: null,
        seo_description: null,
        status: "draft",
        published_at: null,
      },
    ]);
  if (error) throw error;
});

test.afterAll(async () => {
  await adminClient().from("news").delete().in("slug", [published, draft]);
});

test("o mapa do site tem o que está publicado e não os rascunhos", async ({ request }) => {
  // A notícia é criada diretamente na base de dados (sem passar pelo painel,
  // que atualizaria o site logo): o mapa renova-se sozinho em cerca de um minuto.
  test.setTimeout(180_000);
  await expect
    .poll(
      async () =>
        (await (await request.get("/sitemap.xml")).text()).includes(`/noticias/${published}`),
      { timeout: 150_000, intervals: [5_000] },
    )
    .toBe(true);
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("/noticias</loc>");
  expect(xml).not.toContain(draft);
});

test("uma notícia tem endereço canónico, partilha e dados estruturados", async ({ page }) => {
  await page.goto(`/noticias/${published}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Notícia SEO ${tag}`);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    new RegExp(`/noticias/${published}$`),
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Descrição para os motores de pesquisa.",
  );
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    `Notícia SEO ${tag}`,
  );
  await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute(
    "content",
    /\/apple-icon\.png$/,
  );
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.some((json) => JSON.parse(json)["@type"] === "NewsArticle")).toBe(true);
});

test("a página inicial identifica o clube", async ({ page }) => {
  await page.goto("/");
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.some((json) => JSON.parse(json)["@type"] === "SportsOrganization")).toBe(true);
});

test("um endereço inexistente não é indexado", async ({ page }) => {
  await page.goto(`/noticias/nao-existe-${tag}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/não encontrada/i);
  await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
});

test("o ícone do separador não tem fundo e a imagem de partilha existe", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const svg = page.locator('link[rel="icon"][type="image/svg+xml"]');
  await expect(svg).toHaveCount(1);
  const href = (await svg.getAttribute("href"))!;
  // Canto da imagem transparente, tanto no modo claro como no escuro.
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const pixels = await page.evaluate(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 128;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0, 128, 128);
      return {
        corner: [...context.getImageData(2, 64, 1, 1).data],
        figure: [...context.getImageData(64, 70, 1, 1).data],
      };
    }, href);
    expect(pixels.corner[3]).toBe(0);
    expect(pixels.figure[3]).toBe(255);
  }
  for (const path of ["/icon.png", "/apple-icon.png"])
    expect((await request.get(path)).status(), path).toBe(200);
});
