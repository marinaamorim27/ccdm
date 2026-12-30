import { describe, expect, it } from "vitest";
import { parseResultForm } from "@/lib/admin/results/schema";

const TEAM = "6f1c2d3e-4b5a-4c7d-8e9f-0a1b2c3d4e5f";

function form(values: Record<string, string>) {
  const fd = new FormData();
  const base = { team_id: TEAM, played_on: "2026-12-20", kind: "jogo" };
  for (const [key, value] of Object.entries({ ...base, ...values })) fd.set(key, value);
  return fd;
}

describe("parseResultForm", () => {
  it("um jogo precisa dos dois resultados", () => {
    const result = parseResultForm(form({ score_for: "2" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.score_against).toBe("Escreva os dois resultados.");
  });

  it("num jogo o texto da classificação é ignorado", () => {
    const result = parseResultForm(
      form({ score_for: "3", score_against: "1", venue: "casa", result_text: "ignorar" }),
    );
    expect(result.ok).toBe(true);
    if (result.ok)
      expect(result.data).toMatchObject({
        score_for: 3,
        score_against: 1,
        venue: "casa",
        result_text: null,
      });
  });

  it("numa classificação o texto é obrigatório e o marcador fica vazio", () => {
    const empty = parseResultForm(form({ kind: "classificacao", score_for: "3" }));
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.fieldErrors.result_text).toBe("Escreva a classificação.");

    const ok = parseResultForm(
      form({
        kind: "classificacao",
        result_text: "2.º lugar, 100 m",
        score_for: "3",
        venue: "fora",
      }),
    );
    expect(ok.ok && ok.data).toMatchObject({
      score_for: null,
      score_against: null,
      venue: null,
      opponent: null,
      result_text: "2.º lugar, 100 m",
    });
  });

  it("recusa resultados negativos", () => {
    const result = parseResultForm(form({ score_for: "-1", score_against: "0" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.score_for).toBeDefined();
  });

  it("exige a equipa", () => {
    const result = parseResultForm(form({ team_id: "", score_for: "1", score_against: "0" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.team_id).toBe("Escolha a equipa.");
  });

  it("um resultado não se agenda", () => {
    const result = parseResultForm(
      form({ intent: "schedule", score_for: "1", score_against: "0" }),
    );
    expect(result.ok).toBe(false);
  });
});
