import { describe, expect, it } from "vitest";
import { parseContactForm } from "@/lib/contact/schema";

const valid = {
  name: "Ana Silva",
  email: "ana@example.com",
  phone: "",
  subject: "socio",
  message: "Gostava de saber como me posso inscrever.",
  consent: "on",
  website: "",
};

describe("parseContactForm", () => {
  it("aceita uma mensagem válida e limpa espaços", () => {
    const result = parseContactForm({ ...valid, name: "  Ana Silva  " });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toMatchObject({ name: "Ana Silva", subject: "socio", phone: null });
    }
  });

  it("recusa sem consentimento", () => {
    const result = parseContactForm({ ...valid, consent: undefined });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.fieldErrors.consent).toBeDefined();
  });

  it("recusa um email inválido", () => {
    const result = parseContactForm({ ...valid, email: "ana@" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.fieldErrors.email).toMatch(/email/i);
  });

  it("recusa mensagens demasiado curtas ou longas", () => {
    expect(parseContactForm({ ...valid, message: "Olá" }).success).toBe(false);
    expect(parseContactForm({ ...valid, message: "x".repeat(5001) }).success).toBe(false);
  });

  it("um assunto desconhecido passa a 'geral'", () => {
    const result = parseContactForm({ ...valid, subject: "<script>" });
    expect(result.success && result.data.subject).toBe("geral");
  });

  it("assinala o campo armadilha preenchido (robôs)", () => {
    const result = parseContactForm({ ...valid, website: "http://spam.example" });
    expect(result.success).toBe(true);
    expect(result.success && result.data.trap).toBe(true);
  });
});
