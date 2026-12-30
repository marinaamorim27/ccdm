import { describe, expect, it } from "vitest";
import { parseEventForm } from "@/lib/admin/events/schema";

function form(values: Record<string, string>) {
  const fd = new FormData();
  const base = {
    title: "Magusto",
    body: "",
    intent: "save",
    start_date: "2026-11-11",
    start_time: "15:00",
  };
  for (const [key, value] of Object.entries({ ...base, ...values })) fd.set(key, value);
  return fd;
}

describe("parseEventForm", () => {
  it("aceita um evento simples e converte a hora de Lisboa (inverno) para UTC", () => {
    const result = parseEventForm(form({}));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.starts_at).toBe("2026-11-11T15:00:00.000Z");
      expect(result.data.ends_at).toBeNull();
      expect(result.data.all_day).toBe(false);
      expect(result.data.location_id).toBeNull();
      expect(result.data.location_note).toBeNull();
    }
  });

  it("o destaque na página inicial só fica ligado com a caixa marcada", () => {
    const off = parseEventForm(form({}));
    const on = parseEventForm(form({ is_featured: "on" }));
    expect(off.ok && off.data.is_featured).toBe(false);
    expect(on.ok && on.data.is_featured).toBe(true);
  });

  it("início em hora de verão converte para UTC correto", () => {
    const result = parseEventForm(form({ start_date: "2026-07-15", start_time: "21:30" }));
    expect(result.ok && result.data.starts_at).toBe("2026-07-15T20:30:00.000Z");
  });

  it("início sem data ou sem hora dá erro", () => {
    const noDate = parseEventForm(form({ start_date: "" }));
    expect(!noDate.ok && noDate.fieldErrors.start_date).toBe("Escolha a data de início.");
    const noTime = parseEventForm(form({ start_time: "" }));
    expect(!noTime.ok && noTime.fieldErrors.start_time).toBe("Escolha a hora de início.");
  });

  it("dia inteiro sem hora é válido e guarda 00:00 de Lisboa (2026-07-15 → 2026-07-14T23:00:00.000Z)", () => {
    const result = parseEventForm(
      form({ all_day: "on", start_date: "2026-07-15", start_time: "", end_date: "2026-07-16" }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.all_day).toBe(true);
      expect(result.data.starts_at).toBe("2026-07-14T23:00:00.000Z");
      expect(result.data.ends_at).toBe("2026-07-16T22:59:00.000Z");
    }
  });

  it("fim só com data usa a hora do início", () => {
    const result = parseEventForm(form({ end_date: "2026-11-12" }));
    expect(result.ok && result.data.ends_at).toBe("2026-11-12T15:00:00.000Z");
  });

  it("fim antes do início: erro em end_date", () => {
    const result = parseEventForm(form({ end_date: "2026-11-11", end_time: "14:00" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.end_date).toBe("O fim tem de ser depois do início.");
      expect(result.values.title).toBe("Magusto");
    }
  });

  it("local escrito à mão tem no máximo 200 caracteres", () => {
    const result = parseEventForm(form({ location_note: "x".repeat(201) }));
    expect(!result.ok && result.fieldErrors.location_note).toBeTruthy();
    const ok = parseEventForm(form({ location_note: "  Largo da igreja " }));
    expect(ok.ok && ok.data.location_note).toBe("Largo da igreja");
  });
});
