import { describe, expect, it } from "vitest";
import { parsePageForm } from "@/lib/admin/pages/schema";

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries({ title: "Missão", body: "{}", ...values }))
    fd.set(key, value);
  return fd;
}

describe("parsePageForm", () => {
  it("aceita uma página simples", () => {
    const result = parsePageForm(form({ summary: "", intent: "save" }));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.summary).toBeNull();
  });
  it("título vazio", () => {
    const result = parsePageForm(form({ title: " " }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.title).toBe("Escreva o título.");
  });
  it("resumo com mais de 300 caracteres", () => {
    const result = parsePageForm(form({ summary: "a".repeat(301) }));
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.fieldErrors.summary).toBe("O resumo tem no máximo 300 caracteres.");
  });
  it("título para pesquisa com mais de 70 caracteres", () => {
    const result = parsePageForm(form({ seo_title: "a".repeat(71) }));
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.fieldErrors.seo_title).toBe(
        "O título para pesquisa tem no máximo 70 caracteres.",
      );
  });
  it("agendar sem data dá erro na data", () => {
    const result = parsePageForm(form({ intent: "schedule" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.schedule_date).toBeTruthy();
  });
});
