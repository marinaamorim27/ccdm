import { describe, expect, it } from "vitest";
import { OPERATING_STATUS_LABEL } from "@/lib/activities/status";

describe("estado de funcionamento das atividades", () => {
  it("tem rótulos em português", () => {
    expect(OPERATING_STATUS_LABEL).toEqual({
      ativa: "Em funcionamento",
      planeada: "Planeada",
      suspensa: "Suspensa",
      inativa: "Inativa",
    });
  });

  it("nunca apresenta uma atividade não ativa como em funcionamento", () => {
    for (const status of ["planeada", "suspensa", "inativa"] as const) {
      expect(OPERATING_STATUS_LABEL[status]).not.toMatch(/funcionamento/i);
    }
  });
});
