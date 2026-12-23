import { describe, expect, it } from "vitest";
import { isCronAuthorized } from "@/lib/keepalive";
import { robotsHeaders } from "@/lib/seo/robots";

const SECRET = "s".repeat(40);

describe("isCronAuthorized", () => {
  it("aceita só o segredo certo, no formato da Vercel (Bearer)", () => {
    expect(isCronAuthorized(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });

  it.each([
    ["segredo errado", `Bearer ${"t".repeat(40)}`],
    ["segredo com outro tamanho", `Bearer ${SECRET}x`],
    ["sem Bearer", SECRET],
    ["Bearer vazio", "Bearer "],
    ["cabeçalho vazio", ""],
    ["sem cabeçalho", null],
  ])("recusa: %s", (_, header) => {
    expect(isCronAuthorized(header, SECRET)).toBe(false);
  });

  it("recusa tudo se o servidor não tiver um segredo com pelo menos 32 caracteres", () => {
    expect(isCronAuthorized("Bearer ", "")).toBe(false);
    expect(isCronAuthorized("Bearer undefined", undefined)).toBe(false);
    expect(isCronAuthorized("Bearer curto", "curto")).toBe(false);
  });
});

describe("robotsHeaders", () => {
  it("em produção não acrescenta nada (o site pode ser indexado)", () => {
    expect(robotsHeaders("production")).toEqual([]);
  });

  it.each(["preview", "development", undefined])("em %s pede noindex em todas as rotas", (env) => {
    expect(robotsHeaders(env)).toEqual([
      { source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ]);
  });
});
