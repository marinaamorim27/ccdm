import { describe, expect, it } from "vitest";
import { OPERATING_OPTIONS, parseActivityForm } from "@/lib/admin/activities/schema";

const EMPTY_DOC = JSON.stringify({ type: "doc", content: [] });

function form(values: Record<string, string>) {
  const fd = new FormData();
  const base = {
    name: "Futebol",
    category: "desporto",
    operating_status: "planeada",
    body: EMPTY_DOC,
  };
  for (const [key, value] of Object.entries({ ...base, ...values })) fd.set(key, value);
  return fd;
}

describe("parseActivityForm", () => {
  it("aceita uma atividade planeada", () => {
    const result = parseActivityForm(form({}));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.operating_status).toBe("planeada");
      expect(result.data.category).toBe("desporto");
      expect(result.data.location_id).toBeNull();
    }
  });

  it("recusa uma categoria desconhecida", () => {
    const result = parseActivityForm(form({ category: "desconhecida" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.category).toBe("Escolha a categoria.");
  });

  it("exige o estado de funcionamento", () => {
    const result = parseActivityForm(form({ operating_status: "" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.operating_status).toBe("Escolha o estado.");
  });

  it("limita o nome a 120 caracteres", () => {
    const result = parseActivityForm(form({ name: "a".repeat(121) }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.name).toBeDefined();
  });

  it("agendar sem data dá erro", () => {
    const result = parseActivityForm(form({ intent: "schedule" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.schedule_date).toBe("Escolha a data e a hora.");
  });

  it("a opção Planeada explica que o site a mostra como planeada", () => {
    expect(OPERATING_OPTIONS.find((o) => o.value === "planeada")?.help).toBe(
      "Ainda não começou. O site mostra-a como planeada.",
    );
  });
});
