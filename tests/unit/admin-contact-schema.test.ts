import { describe, expect, it } from "vitest";
import { parseContactForm } from "@/lib/admin/contacts/schema";

function parse(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries({ label: "Secretaria", ...values })) fd.set(key, value);
  return parseContactForm(fd);
}
const errors = (result: ReturnType<typeof parse>) => (result.ok ? {} : result.fieldErrors);

describe("parseContactForm", () => {
  it("email gera mailto:", () => {
    const result = parse({ kind: "email", value: "geral@exemplo.pt", is_public: "on" });
    expect(result.ok && result.data).toMatchObject({
      url: "mailto:geral@exemplo.pt",
      is_public: true,
    });
  });
  it("email inválido", () => {
    expect(errors(parse({ kind: "email", value: "geral@" })).value).toBe(
      "Escreva um email válido.",
    );
  });
  it("telefone gera tel: sem espaços", () => {
    const result = parse({ kind: "phone", value: "+351 912 345 678" });
    expect(result.ok && result.data.url).toBe("tel:+351912345678");
  });
  it("telefone com letras é recusado", () => {
    expect(errors(parse({ kind: "phone", value: "000 000 000 (exemplo)" })).value).toBe(
      "Escreva só algarismos e espaços, com + no início se for internacional.",
    );
  });
  it("rede social precisa de ligação https", () => {
    expect(errors(parse({ kind: "social", value: "Facebook" })).url).toBe(
      "Escreva a ligação da rede social.",
    );
    expect(errors(parse({ kind: "social", value: "Facebook", url: "http://x.pt" })).url).toBe(
      "A ligação tem de começar por https://.",
    );
    const ok = parse({ kind: "social", value: "Facebook", url: "https://facebook.com/ccdm" });
    expect(ok.ok && ok.data.url).toBe("https://facebook.com/ccdm");
  });
  it("morada e horário ignoram a ligação", () => {
    const address = parse({ kind: "address", value: "Rua", url: "https://mapa.pt" });
    expect(address.ok && address.data.url).toBeNull();
    const hours = parse({ kind: "hours", value: "Terças, 18h–20h", url: "https://x.pt" });
    expect(hours.ok && hours.data.url).toBeNull();
  });
  it("outro: ligação opcional, mas sempre https", () => {
    const none = parse({ kind: "other", value: "NIF 000" });
    expect(none.ok && none.data.url).toBeNull();
    expect(errors(parse({ kind: "other", value: "x", url: "ftp://x" })).url).toBe(
      "A ligação tem de começar por https://.",
    );
  });
  it("tipo, nome e valor", () => {
    expect(errors(parse({ kind: "fax", value: "1" })).kind).toBe("Escolha um tipo da lista.");
    expect(errors(parse({ kind: "address", label: " ", value: "Rua" })).label).toBe(
      "Escreva o nome.",
    );
    expect(errors(parse({ kind: "address", label: "a".repeat(81), value: "Rua" })).label).toBe(
      "O nome tem no máximo 80 caracteres.",
    );
    expect(errors(parse({ kind: "address", value: " " })).value).toBe("Escreva o valor.");
  });
  it("mostrar no site só com on", () => {
    const off = parse({ kind: "address", value: "Rua" });
    expect(off.ok && off.data.is_public).toBe(false);
  });
});
