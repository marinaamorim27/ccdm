import { describe, expect, it } from "vitest";
import { slugify, uniqueSlug } from "@/lib/admin/slug";

describe("slugify", () => {
  it("remove acentos, pontuação e espaços", () => {
    expect(slugify("Vitória no Dérbi: 3-1 em Macieira!")).toBe("vitoria-no-derbi-3-1-em-macieira");
  });
  it("devolve vazio quando não sobra nada", () => {
    expect(slugify("   ")).toBe("");
    expect(slugify("¿?!")).toBe("");
  });
  it("corta em 120 caracteres sem hífen no fim", () => {
    expect(slugify("a".repeat(200)).length).toBeLessThanOrEqual(120);
    expect(slugify(`${"a".repeat(119)} b`)).not.toMatch(/-$/);
  });
  it("cumpre o domínio slug da base de dados", () => {
    expect(slugify("Ténis de Mesa — Época 2026/27")).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});

describe("uniqueSlug", () => {
  it("usa o endereço base quando está livre", () => {
    expect(uniqueSlug("jogo", new Set())).toBe("jogo");
  });
  it("acrescenta o primeiro sufixo livre", () => {
    expect(uniqueSlug("jogo", new Set(["jogo"]))).toBe("jogo-2");
    expect(uniqueSlug("jogo", new Set(["jogo", "jogo-2"]))).toBe("jogo-3");
  });
  it("não ultrapassa 120 caracteres com o sufixo", () => {
    const base = "a".repeat(120);
    const result = uniqueSlug(base, new Set([base]));
    expect(result.length).toBeLessThanOrEqual(120);
    expect(result.endsWith("-2")).toBe(true);
  });
});
