import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy, buildSecurityHeaders } from "@/lib/security/headers";

const directive = (csp: string, name: string) =>
  csp.split("; ").find((entry) => entry.startsWith(`${name} `)) ?? "";

describe("Content-Security-Policy", () => {
  const csp = buildContentSecurityPolicy({ supabaseUrl: "https://abc.supabase.co", isDev: false });

  it("bloqueia objetos, iframes externos e envio de formulários para fora", () => {
    expect(directive(csp, "object-src")).toBe("object-src 'none'");
    expect(directive(csp, "frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(directive(csp, "form-action")).toBe("form-action 'self'");
    expect(directive(csp, "base-uri")).toBe("base-uri 'self'");
  });

  it("autoriza apenas o Supabase do projeto para imagens e ligações", () => {
    expect(directive(csp, "img-src")).toContain("https://abc.supabase.co");
    expect(directive(csp, "connect-src")).toContain("wss://abc.supabase.co");
    expect(directive(csp, "connect-src")).not.toContain("ws:");
  });

  it("não permite eval em produção", () => {
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("funciona sem URL do Supabase", () => {
    expect(() => buildContentSecurityPolicy({ isDev: true })).not.toThrow();
  });
});

describe("buildSecurityHeaders", () => {
  it("inclui HSTS apenas fora de desenvolvimento", () => {
    const names = (isDev: boolean) => buildSecurityHeaders({ isDev }).map((h) => h.key);
    expect(names(false)).toContain("Strict-Transport-Security");
    expect(names(true)).not.toContain("Strict-Transport-Security");
  });
});
