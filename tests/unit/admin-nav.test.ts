import { describe, expect, it } from "vitest";
import { navFor } from "@/lib/admin/nav";

describe("navFor", () => {
  it("o editor vê Início, Notícias, Eventos e Fotografias", () => {
    expect(navFor("editor").map((item) => item.href)).toEqual([
      "/admin",
      "/admin/noticias",
      "/admin/eventos",
      "/admin/fotografias",
    ]);
  });
  it("a direção e o administrador veem pelo menos o mesmo que o editor", () => {
    const editor = navFor("editor").map((item) => item.href);
    for (const role of ["direcao", "admin"] as const) {
      expect(navFor(role).map((item) => item.href)).toEqual(expect.arrayContaining(editor));
    }
  });
});
