import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { adminClient } from "../support/supabase";

/**
 * Uma notícia agendada aparece sozinha no site depois da hora marcada, sem
 * ninguém mexer no painel: a cache dos dados públicos renova-se a cada minuto
 * (cacheLife "minutes" do Next).
 */
const slug = `agendada-${randomUUID().slice(0, 8)}`;
const title = `Notícia agendada ${slug}`;

test.afterAll(async () => {
  await adminClient().from("news").delete().eq("slug", slug);
});

test("uma notícia agendada aparece sozinha depois da hora", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Espera minutos: corre só num projeto.");
  test.setTimeout(300_000);
  const at = new Date(Date.now() + 60_000).toISOString();
  const { error } = await adminClient()
    .from("news")
    .insert({ slug, title, status: "published", published_at: at });
  if (error) throw error;

  await page.goto("/noticias");
  await expect(page.getByRole("link", { name: title })).toHaveCount(0);
  await page.goto(`/noticias/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/não encontrada/i);

  // A lista chega em streaming e pode só aparecer umas décimas depois de a página
  // abrir: em cada tentativa, espera por ela em vez de contar logo.
  await expect(async () => {
    await page.goto("/noticias");
    await expect(page.getByRole("link", { name: title })).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 240_000, intervals: [10_000] });
});
