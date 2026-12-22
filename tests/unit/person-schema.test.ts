import { describe, expect, it } from "vitest";
import { parsePersonForm } from "@/lib/admin/people/schema";

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) fd.set(key, value);
  return fd;
}

describe("parsePersonForm", () => {
  it("exige o nome", () => {
    const result = parsePersonForm(form({ name: " " }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.name).toBe("Escreva o nome.");
  });

  it("sem a caixa marcada a pessoa não aparece no site", () => {
    const result = parsePersonForm(form({ name: "Ana" }));
    expect(result.ok && result.data.is_public).toBe(false);
  });

  it("com a caixa marcada a pessoa aparece no site", () => {
    const result = parsePersonForm(form({ name: "Ana", is_public: "on" }));
    expect(result.ok && result.data.is_public).toBe(true);
  });

  it("limita a nota biográfica a 2000 caracteres", () => {
    const result = parsePersonForm(form({ name: "Ana", bio: "a".repeat(2001) }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.bio).toBeDefined();
  });

  it("recusa uma fotografia que não seja um identificador", () => {
    const result = parsePersonForm(form({ name: "Ana", photo_media_id: "x" }));
    expect(result.ok).toBe(false);
  });
});
