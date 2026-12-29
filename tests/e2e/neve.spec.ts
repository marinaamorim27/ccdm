import { expect, test } from "@playwright/test";

test("neva no site de 1 de dezembro ao Dia de Reis, e pode parar-se", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-12-24T12:00:00Z"));
  await page.goto("/");
  const snow = page.locator("[data-neve]");
  await expect(snow).toBeVisible();
  await page.getByRole("button", { name: "Parar a neve" }).click();
  await expect(snow).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Mostrar a neve" })).toBeVisible();
});

test("fora da época de Natal não neva", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-07T12:00:00Z"));
  await page.goto("/");
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await page.waitForLoadState("load");
  await expect(page.locator("[data-neve]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Parar a neve" })).toHaveCount(0);
});

test("quem pede menos movimento não vê a neve", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.setFixedTime(new Date("2027-12-24T12:00:00Z"));
  await page.goto("/");
  await expect(page.locator("[data-neve]")).toBeAttached();
  await expect(page.locator("[data-neve]")).toBeHidden();
});
