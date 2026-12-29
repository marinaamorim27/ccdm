import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { adminClient } from "../support/supabase";
import { captureAction, replayAction } from "./support/actions";
import { createStaff, removeStaff, staffPage, type StaffUser } from "./support/staff";

/**
 * O Next data uma página gerada pelo fim da geração: se alguém gravar enquanto
 * ela está a ser gerada, a página antiga passa por nova (src/lib/admin/cache.ts).
 */
let direcao: StaffUser | undefined;
const tag = randomUUID().slice(0, 8);
const [ana, rui] = [`Ana ${tag}`, `Rui ${tag}`];

test.beforeAll(async ({}, testInfo) => {
  if (testInfo.project.name !== "desktop") return;
  direcao = await createStaff("direcao");
  const { data, error } = await adminClient()
    .from("people")
    .insert([ana, rui].map((name) => ({ name, is_public: true })))
    .select("id, name");
  if (error) throw error;
  const members = await adminClient()
    .from("board_members")
    .insert(
      data.map((person) => ({
        person_id: person.id,
        position: "Vogal",
        term_label: `Mandato ${tag}`,
        sort_order: person.name === ana ? 900_010 : 900_020,
      })),
    );
  if (members.error) throw members.error;
});

test.afterAll(async () => {
  await adminClient().from("people").delete().like("name", `%${tag}%`);
  await removeStaff(direcao);
});

test("gravar enquanto a página «Sobre» está a ser gerada não a deixa desatualizada", async ({
  browser,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Escreve dados: só no projeto desktop.");
  test.setTimeout(90_000);
  const { context, page } = await staffPage(browser, baseURL!, direcao!);
  await page.goto("/admin/direcao");
  const move = (direction: "Subir" | "Descer") =>
    captureAction(page, () => page.getByRole("button", { name: `${direction} «${ana}»` }).click());
  const down = await move("Descer");
  await page.goto("/admin/direcao");
  // «Subir» só fica ativo depois de descer.
  await replayAction(context, down);
  await page.goto("/admin/direcao");
  const up = await move("Subir");

  const anaFirst = async () => {
    const html = await (await context.request.get("/sobre")).text();
    return html.indexOf(ana) < html.indexOf(rui);
  };
  for (let round = 0; round < 24; round++) {
    const [first, second] = round % 2 ? [down, up] : [up, down];
    const expected = first === down; // depois da segunda gravação
    await replayAction(context, first);
    const inFlight = anaFirst();
    await page.waitForTimeout((round >> 1) * 5);
    await replayAction(context, second);
    await inFlight;
    // Certa já ou, no máximo, uns segundos depois; sem a correção ficava um minuto assim.
    await expect.poll(anaFirst, { timeout: 6_000, intervals: [500] }).toBe(expected);
  }
  await context.close();
});
