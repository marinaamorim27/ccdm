import { describe, expect, it } from "vitest";
import { DISPLAY_STATUS_LABEL, displayStatus } from "@/lib/admin/status";

const now = new Date("2026-12-22T12:00:00Z");

describe("displayStatus", () => {
  it("distingue rascunho de conteúdo retirado", () => {
    expect(displayStatus("draft", null, now)).toBe("rascunho");
    expect(displayStatus("draft", "2026-12-01T10:00:00Z", now)).toBe("retirado");
    expect(displayStatus("archived", null, now)).toBe("retirado");
  });
  it("distingue agendado de publicado", () => {
    expect(displayStatus("published", "2026-12-23T10:00:00Z", now)).toBe("agendado");
    expect(displayStatus("published", "2026-12-22T12:00:00Z", now)).toBe("publicado");
    expect(displayStatus("published", null, now)).toBe("publicado");
  });
  it("tem rótulos em português", () => {
    expect(DISPLAY_STATUS_LABEL).toEqual({
      rascunho: "Rascunho",
      retirado: "Retirado",
      agendado: "Agendado",
      publicado: "Publicado",
    });
  });
});
