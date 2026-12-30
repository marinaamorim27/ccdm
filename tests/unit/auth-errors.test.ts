import { describe, expect, it } from "vitest";
import { authErrorMessage, GENERIC_AUTH_ERROR, validateNewPassword } from "@/lib/auth/errors";

describe("authErrorMessage", () => {
  it("uma conta bloqueada mostra o mesmo erro genérico (não revela que o email existe)", () => {
    expect(authErrorMessage({ code: "user_banned" })).toBe("Email ou palavra-passe incorretos.");
  });
  it("traduz erros conhecidos", () => {
    expect(authErrorMessage({ code: "invalid_credentials" })).toBe(
      "Email ou palavra-passe incorretos.",
    );
  });

  it("não revela se o email existe ou está por confirmar", () => {
    expect(authErrorMessage({ code: "email_not_confirmed" })).toBe(
      authErrorMessage({ code: "invalid_credentials" }),
    );
  });

  it("usa uma mensagem genérica para erros desconhecidos", () => {
    expect(authErrorMessage({ code: "algo_novo" })).toBe(GENERIC_AUTH_ERROR);
    expect(authErrorMessage(null)).toBe(GENERIC_AUTH_ERROR);
  });
});

describe("validateNewPassword", () => {
  it.each([
    ["curta1", "curta1", /10 caracteres/],
    ["sonumerosnao", "sonumerosnao", /letras e números/],
    ["1234567890", "1234567890", /letras e números/],
    ["Valida12345", "Diferente123", /não coincidem/],
    [`a1${"x".repeat(80)}`, `a1${"x".repeat(80)}`, /72/],
  ])("recusa %s", (password, confirmation, message) => {
    expect(validateNewPassword(password, confirmation)).toMatch(message);
  });

  it("aceita uma palavra-passe válida", () => {
    expect(validateNewPassword("Macieira2026", "Macieira2026")).toBeNull();
  });
});
