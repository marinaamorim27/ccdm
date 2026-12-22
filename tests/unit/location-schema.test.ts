import { describe, expect, it } from "vitest";
import { parseLocationForm } from "@/lib/admin/locations/schema";

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) fd.set(key, value);
  return fd;
}

describe("parseLocationForm", () => {
  it("exige o nome", () => {
    const result = parseLocationForm(form({ name: "   " }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.name).toBe("Escreva o nome.");
  });

  it("só aceita ligações para o mapa com https", () => {
    const result = parseLocationForm(form({ name: "Campo", maps_url: "http://x.pt" }));
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.fieldErrors.maps_url).toBe("Use um endereço que comece por https://.");
  });

  it("campos opcionais vazios ficam a null", () => {
    const result = parseLocationForm(form({ name: " Campo ", maps_url: "", address: "" }));
    expect(result.ok).toBe(true);
    if (result.ok)
      expect(result.data).toEqual({ name: "Campo", address: null, maps_url: null, notes: null });
  });

  it("limita a morada a 300 caracteres", () => {
    const result = parseLocationForm(form({ name: "Campo", address: "a".repeat(301) }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.address).toBeDefined();
  });

  it("devolve os valores escritos quando há erros", () => {
    const result = parseLocationForm(form({ name: "", address: "Rua 1" }));
    expect(result.values.address).toBe("Rua 1");
  });
});
