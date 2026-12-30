import { afterEach, describe, expect, it, vi } from "vitest";
import { contactConfig, ContactConfigError, DEFAULT_MIN_SECONDS } from "@/lib/contact/config";

afterEach(() => vi.unstubAllEnvs());

const longSecret = "s".repeat(40);

describe("contactConfig", () => {
  it("em produção sem segredo ou sem Turnstile, o formulário fica desativado", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_ENV", "production");
    vi.stubEnv("CONTACT_FORM_SECRET", "");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "x");
    expect(() => contactConfig()).toThrow(ContactConfigError);
    vi.stubEnv("CONTACT_FORM_SECRET", "curto");
    expect(() => contactConfig()).toThrow(ContactConfigError);
    vi.stubEnv("CONTACT_FORM_SECRET", longSecret);
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    expect(() => contactConfig()).toThrow(ContactConfigError);
  });

  it("em produção ignora CONTACT_MIN_SECONDS", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_ENV", "preview");
    vi.stubEnv("CONTACT_FORM_SECRET", longSecret);
    vi.stubEnv("TURNSTILE_SECRET_KEY", "chave");
    vi.stubEnv("CONTACT_MIN_SECONDS", "0");
    expect(contactConfig()).toMatchObject({
      secret: longSecret,
      turnstileSecret: "chave",
      minSeconds: DEFAULT_MIN_SECONDS,
    });
  });

  it("em desenvolvimento funciona sem chaves e aceita encurtar o tempo mínimo", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_ENV", "development");
    vi.stubEnv("CONTACT_FORM_SECRET", "");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    vi.stubEnv("CONTACT_MIN_SECONDS", "0");
    const config = contactConfig();
    expect(config.turnstileSecret).toBeNull();
    expect(config.minSeconds).toBe(0);
    expect(config.secret.length).toBeGreaterThanOrEqual(32);
  });
});
