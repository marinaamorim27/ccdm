import { describe, expect, it } from "vitest";
import { navFor } from "@/lib/admin/nav";

describe("navFor", () => {
  it("o editor vê as secções de conteúdos, Atividades, Resultados e Locais", () => {
    expect(navFor("editor").map((item) => item.href)).toEqual([
      "/admin",
      "/admin/noticias",
      "/admin/eventos",
      "/admin/fotografias",
      "/admin/galerias",
      "/admin/atividades",
      "/admin/resultados",
      "/admin/locais",
    ]);
  });
  it("o editor não vê Pessoas nem Direção", () => {
    const labels = navFor("editor").map((item) => item.label);
    expect(labels).not.toContain("Pessoas");
    expect(labels).not.toContain("Direção");
  });
  it("a direção vê Pessoas e Direção", () => {
    expect(navFor("direcao").map((item) => item.label)).toEqual(
      expect.arrayContaining(["Pessoas", "Direção"]),
    );
  });
  it("a direção e o administrador veem pelo menos o mesmo que o editor", () => {
    const editor = navFor("editor").map((item) => item.href);
    for (const role of ["direcao", "admin"] as const) {
      expect(navFor(role).map((item) => item.href)).toEqual(expect.arrayContaining(editor));
    }
  });
});
