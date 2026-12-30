import { describe, expect, it } from "vitest";
import { isSecretKey, parsePublicEnv } from "@/lib/env";
import { parseServerEnv } from "@/lib/env.server";

const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
const fakeJwt = (role: string) =>
  `${base64url({ alg: "HS256" })}.${base64url({ role })}.assinatura`;

const valid = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:64321",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_exemplo_1234567890",
};

describe("parsePublicEnv", () => {
  it("aceita uma configuração válida e aplica valores por omissão", () => {
    const env = parsePublicEnv(valid);
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
    expect(env.NEXT_PUBLIC_SITE_ENV).toBe("development");
  });

  it("rejeita a falta do URL do Supabase", () => {
    expect(() => parsePublicEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: undefined })).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL/,
    );
  });

  it("rejeita URLs que não sejam http(s)", () => {
    expect(() =>
      parsePublicEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: "javascript:alert(1)" }),
    ).toThrow();
  });

  it("recusa uma chave secreta numa variável pública", () => {
    expect(() =>
      parsePublicEnv({
        ...valid,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_abcdefghijklmnopqrst",
      }),
    ).toThrow(/chave secreta/);
    expect(() =>
      parsePublicEnv({ ...valid, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: fakeJwt("service_role") }),
    ).toThrow(/chave secreta/);
  });

  it("rejeita um ambiente desconhecido", () => {
    expect(() => parsePublicEnv({ ...valid, NEXT_PUBLIC_SITE_ENV: "staging" })).toThrow();
  });
});

describe("isSecretKey", () => {
  it("distingue chaves públicas de secretas", () => {
    expect(isSecretKey("sb_publishable_abc")).toBe(false);
    expect(isSecretKey(fakeJwt("anon"))).toBe(false);
    expect(isSecretKey(fakeJwt("service_role"))).toBe(true);
    expect(isSecretKey("sb_secret_abc")).toBe(true);
    expect(isSecretKey("a.b.c")).toBe(false);
  });
});

describe("parseServerEnv", () => {
  it("exige a chave secreta sem a revelar na mensagem de erro", () => {
    try {
      parseServerEnv({ SUPABASE_SECRET_KEY: "curta" });
      expect.unreachable();
    } catch (error) {
      expect((error as Error).message).toContain("SUPABASE_SECRET_KEY");
      expect((error as Error).message).not.toContain("curta");
    }
  });
});
