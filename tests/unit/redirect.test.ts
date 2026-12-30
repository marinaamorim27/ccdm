import { describe, expect, it } from "vitest";
import { isPublicAdminPath, safeAdminRedirect } from "@/lib/auth/redirect";

describe("safeAdminRedirect", () => {
  it.each([
    ["/admin/noticias", "/admin/noticias"],
    ["/admin/noticias?estado=rascunho", "/admin/noticias?estado=rascunho"],
    ["/admin", "/admin"],
  ])("aceita o caminho interno %s", (input, expected) => {
    expect(safeAdminRedirect(input)).toBe(expected);
  });

  it.each([
    null,
    undefined,
    "",
    "https://exemplo.com/admin",
    "//exemplo.com/admin",
    "/\\exemplo.com",
    "/admin\\..\\..\\x",
    "javascript:alert(1)",
    "/noticias",
    "/administrador",
    "/admin/../noticias",
    "/admin/entrar",
    "/admin\t/x",
  ])("recusa %s e volta ao painel", (input) => {
    expect(safeAdminRedirect(input)).toBe("/admin");
  });
});

describe("isPublicAdminPath", () => {
  it("só considera públicas as páginas de entrada e recuperação", () => {
    expect(isPublicAdminPath("/admin/entrar")).toBe(true);
    expect(isPublicAdminPath("/admin/recuperar")).toBe(true);
    expect(isPublicAdminPath("/admin")).toBe(false);
    expect(isPublicAdminPath("/admin/entrarX")).toBe(false);
    expect(isPublicAdminPath("/admin/noticias")).toBe(false);
  });
});
