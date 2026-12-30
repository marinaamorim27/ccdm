import { describe, expect, it } from "vitest";
import { formatRating } from "@/lib/activities/sections";
import { parseItemForm, parseSectionForm } from "@/lib/admin/sections/schema";

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) fd.set(key, value);
  return fd;
}

describe("parseSectionForm", () => {
  it("aceita um tipo conhecido e recusa os outros", () => {
    expect(
      parseSectionForm(form({ kind: "livros", title: "Livros", is_visible: "on" })),
    ).toMatchObject({
      ok: true,
      data: { kind: "livros", title: "Livros", is_visible: true, league_position: null },
    });
    expect(parseSectionForm(form({ kind: "outro", title: "X" })).ok).toBe(false);
    expect(parseSectionForm(form({ kind: "livros", title: " " })).ok).toBe(false);
  });
});

describe("classificação", () => {
  const parse = (values: Record<string, string>) =>
    parseSectionForm(form({ kind: "classificacao", title: "Classificação", ...values }));

  it("aceita o lugar, os pontos e uma ligação segura", () => {
    expect(
      parse({ league_position: "7", league_points: "0", league_url: "https://exemplo.pt" }),
    ).toMatchObject({
      ok: true,
      data: { league_position: 7, league_points: 0, league_url: "https://exemplo.pt" },
    });
  });

  it.each<Record<string, string>>([
    { league_position: "0" },
    { league_position: "7.º" },
    { league_points: "-3" },
    { league_url: "http://exemplo.pt" },
    { league_url: "javascript:alert(1)" },
  ])("recusa %o", (values) => {
    expect(parse(values).ok).toBe(false);
  });
});

describe("parseItemForm", () => {
  it.each([
    ["8", 8],
    ["7,5", 7.5],
    ["7.5", 7.5],
    ["10", 10],
    ["0", 0],
    ["", null],
  ])("nota %s", (text, rating) => {
    const result = parseItemForm(form({ title: "Livro", rating: text }));
    expect(result.ok && result.data.rating).toBe(rating);
  });

  it.each(["11", "10,5", "-1", "8/10", "oito", "7,55"])("recusa a nota %s", (rating) => {
    expect(parseItemForm(form({ title: "Livro", rating })).ok).toBe(false);
  });

  it("sem visto, a pessoa não está autorizada", () => {
    const result = parseItemForm(form({ title: "Pessoa" }));
    expect(result.ok && result.data.is_public).toBe(false);
  });
});

it("as notas escrevem-se com vírgula", () => {
  expect(formatRating(7.5)).toBe("7,5");
  expect(formatRating(8)).toBe("8");
});
