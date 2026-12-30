import { describe, expect, it } from "vitest";
import { decideAccess, type AccessInput } from "@/lib/auth/access";
import { hasMinRole, isRole } from "@/lib/auth/roles";

const base: AccessInput = {
  hasSession: true,
  profile: { role: "editor", isActive: true },
  aal: "aal1",
  hasVerifiedFactor: false,
};

describe("decideAccess", () => {
  it("sem sessão → entrar", () => {
    expect(decideAccess({ ...base, hasSession: false, profile: null })).toEqual({ kind: "login" });
  });

  it("conta inativa ou sem perfil → sem acesso", () => {
    expect(decideAccess({ ...base, profile: { role: "admin", isActive: false } }).kind).toBe(
      "inactive",
    );
    expect(decideAccess({ ...base, profile: null }).kind).toBe("inactive");
  });

  it("editor sem verificação em dois passos entra", () => {
    expect(decideAccess(base)).toEqual({ kind: "ok", role: "editor" });
  });

  it("quem ativou a verificação em dois passos tem de a usar", () => {
    expect(decideAccess({ ...base, hasVerifiedFactor: true }).kind).toBe("mfa_verify");
    expect(decideAccess({ ...base, hasVerifiedFactor: true, aal: "aal2" }).kind).toBe("ok");
  });

  it("administrador é obrigado a ativar a verificação em dois passos", () => {
    const admin = { ...base, profile: { role: "admin" as const, isActive: true } };
    expect(decideAccess(admin).kind).toBe("mfa_enroll");
    expect(decideAccess({ ...admin, hasVerifiedFactor: true }).kind).toBe("mfa_verify");
    expect(decideAccess({ ...admin, hasVerifiedFactor: true, aal: "aal2" }).kind).toBe("ok");
  });

  it("respeita a função mínima da página", () => {
    expect(decideAccess(base, "direcao").kind).toBe("forbidden");
    expect(
      decideAccess({ ...base, profile: { role: "direcao", isActive: true } }, "direcao").kind,
    ).toBe("ok");
    expect(
      decideAccess({ ...base, profile: { role: "direcao", isActive: true } }, "admin").kind,
    ).toBe("forbidden");
  });
});

describe("funções", () => {
  it("ordena editor < direção < administrador", () => {
    expect(hasMinRole("admin", "direcao")).toBe(true);
    expect(hasMinRole("direcao", "admin")).toBe(false);
    expect(hasMinRole("editor", "editor")).toBe(true);
  });

  it("valida nomes de funções", () => {
    expect(isRole("direcao")).toBe(true);
    expect(isRole("superadmin")).toBe(false);
    expect(isRole(undefined)).toBe(false);
  });
});
