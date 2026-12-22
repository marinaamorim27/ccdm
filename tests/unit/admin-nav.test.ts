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
      "/admin/conta",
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
  it("só a direção vê Páginas, Contactos, Mensagens e Histórico, depois de Direção", () => {
    const editor = navFor("editor").map((item) => item.label);
    for (const label of ["Páginas", "Contactos", "Mensagens", "Histórico"])
      expect(editor).not.toContain(label);
    const direcao = navFor("direcao").map((item) => item.href);
    const start = direcao.indexOf("/admin/direcao");
    expect(direcao.slice(start + 1, start + 5)).toEqual([
      "/admin/paginas",
      "/admin/contactos",
      "/admin/mensagens",
      "/admin/historico",
    ]);
  });
  it("a direção e o administrador veem pelo menos o mesmo que o editor", () => {
    const editor = navFor("editor").map((item) => item.href);
    for (const role of ["direcao", "admin"] as const) {
      expect(navFor(role).map((item) => item.href)).toEqual(expect.arrayContaining(editor));
    }
  });
  it("só o administrador vê Equipa; todos veem A minha conta no fim", () => {
    const admin = navFor("admin").map((item) => item.label);
    expect(admin.slice(-2)).toEqual(["Equipa", "A minha conta"]);
    for (const role of ["editor", "direcao"] as const) {
      const labels = navFor(role).map((item) => item.label);
      expect(labels).not.toContain("Equipa");
      expect(labels.at(-1)).toBe("A minha conta");
    }
  });
});
