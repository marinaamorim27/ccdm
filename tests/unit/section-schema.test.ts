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
    expect(parseSectionForm(form({ kind: "livros", title: "Livros", is_visible: "on" }))).toEqual(
      expect.objectContaining({
        ok: true,
        data: { kind: "livros", title: "Livros", is_visible: true },
      }),
    );
    expect(parseSectionForm(form({ kind: "outro", title: "X" })).ok).toBe(false);
    expect(parseSectionForm(form({ kind: "livros", title: " " })).ok).toBe(false);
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
