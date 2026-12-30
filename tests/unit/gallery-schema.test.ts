import { describe, expect, it } from "vitest";
import { parseGalleryForm } from "@/lib/admin/galleries/schema";

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries({ title: "Jogo de Natal", intent: "save", ...values }))
    fd.set(key, value);
  return fd;
}

describe("parseGalleryForm", () => {
  it("recusa um título vazio", () => {
    const result = parseGalleryForm(form({ title: "  " }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.title).toBeDefined();
  });
  it("uma data vazia fica null", () => {
    const result = parseGalleryForm(form({ taken_on: "" }));
    expect(result.ok && result.data.taken_on).toBeNull();
  });
  it("aceita uma data válida", () => {
    const result = parseGalleryForm(form({ taken_on: "2026-12-13" }));
    expect(result.ok && result.data.taken_on).toBe("2026-12-13");
  });
  it("recusa uma data inválida", () => {
    const result = parseGalleryForm(form({ taken_on: "ontem" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.taken_on).toBeDefined();
  });
  it("recusa uma descrição com mais de 1000 caracteres", () => {
    const result = parseGalleryForm(form({ description: "a".repeat(1001) }));
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.fieldErrors.description).toBe("A descrição tem no máximo 1000 caracteres.");
  });
  it("recusa uma atividade inválida", () => {
    const result = parseGalleryForm(form({ activity_id: "x" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.activity_id).toBeDefined();
  });
});
