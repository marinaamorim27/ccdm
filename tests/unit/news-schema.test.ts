import { describe, expect, it } from "vitest";
import { parseNewsForm } from "@/lib/admin/news/schema";

const doc = (href: string) =>
  JSON.stringify({
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text: "Ver", marks: [{ type: "link", attrs: { href } }] }],
      },
    ],
  });

function form(values: Record<string, string>) {
  const fd = new FormData();
  const base = { title: "Torneio de Natal", body: doc("https://ccdm.pt"), intent: "save" };
  for (const [key, value] of Object.entries({ ...base, ...values })) fd.set(key, value);
  return fd;
}

describe("parseNewsForm", () => {
  it("aceita uma notícia simples", () => {
    const result = parseNewsForm(form({}));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.title).toBe("Torneio de Natal");
      expect(result.data.excerpt).toBeNull();
      expect(result.data.cover_media_id).toBeNull();
      expect(result.data.slug).toBeNull();
      expect(result.intent).toBe("save");
    }
  });

  it("título vazio dá erro 'Escreva o título.'", () => {
    const result = parseNewsForm(form({ title: "   " }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.title).toBe("Escreva o título.");
      expect(result.values.title).toBe("   ");
    }
  });

  it("endereço com maiúsculas ou acentos dá erro", () => {
    for (const slug of ["Torneio", "torneio-de-natação", "a--b", "-a"]) {
      const result = parseNewsForm(form({ slug }));
      expect(result.ok, slug).toBe(false);
      if (!result.ok) expect(result.fieldErrors.slug).toBeTruthy();
    }
    expect(parseNewsForm(form({ slug: "torneio-2027" })).ok).toBe(true);
  });

  it("agendar sem data dá erro junto a schedule_date", () => {
    const result = parseNewsForm(form({ intent: "schedule" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.schedule_date).toBe("Escolha a data e a hora.");
  });

  it("agendar com data e hora de Lisboa guarda em UTC", () => {
    const result = parseNewsForm(
      form({ intent: "schedule", schedule_date: "2027-07-01", schedule_time: "10:00" }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.scheduleIso).toBe("2027-07-01T09:00:00.000Z");
  });

  it("body com javascript: é aceite sem a ligação", () => {
    const result = parseNewsForm(form({ body: doc("javascript:alert(1)") }));
    expect(result.ok).toBe(true);
    if (result.ok) expect(JSON.stringify(result.data.body)).not.toContain("javascript");
  });

  it("fotografia de capa tem de ser um identificador válido", () => {
    const result = parseNewsForm(form({ cover_media_id: "não-é-um-id" }));
    expect(result.ok).toBe(false);
  });
});
