import { describe, expect, it } from "vitest";
import {
  isPageKey,
  PAGE_CATALOG,
  pagePublicPath,
  pageStatusLabel,
} from "@/lib/admin/pages/catalog";

describe("catálogo das páginas", () => {
  it("tem as cinco páginas por esta ordem", () => {
    expect(PAGE_CATALOG.map((page) => page.key)).toEqual([
      "historia",
      "missao",
      "instalacoes",
      "privacidade",
      "apresentacao",
    ]);
  });
  it("só aceita as chaves do catálogo", () => {
    expect(isPageKey("missao")).toBe(true);
    expect(isPageKey("sobre")).toBe(false);
    expect(isPageKey(undefined)).toBe(false);
  });
  it("sabe onde cada página aparece no site", () => {
    expect(pagePublicPath("historia")).toBe("/sobre#historia");
    expect(pagePublicPath("instalacoes")).toBe("/sobre#instalacoes");
    expect(pagePublicPath("privacidade")).toBe("/privacidade");
    expect(pagePublicPath("apresentacao")).toBe("/");
  });
  it("estados no feminino, como no desenho", () => {
    expect(pageStatusLabel(null)).toBe("Ainda não escrita");
    expect(pageStatusLabel("publicado")).toBe("Publicada");
    expect(pageStatusLabel("agendado")).toBe("Agendada");
    expect(pageStatusLabel("rascunho")).toBe("Rascunho");
    expect(pageStatusLabel("retirado")).toBe("Retirada do site");
  });
});
