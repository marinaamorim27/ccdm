import { describe, expect, it } from "vitest";
import { isPreviewKind, previewPath, safeReturnPath } from "@/lib/preview/paths";

describe("previewPath", () => {
  it("cada tipo abre a página pública correspondente", () => {
    expect(previewPath("noticia", { slug: "festa" })).toBe("/noticias/festa");
    expect(previewPath("evento", { slug: "jogo" })).toBe("/agenda/jogo");
    expect(previewPath("galeria", { slug: "fotos" })).toBe("/galeria/fotos");
  });

  it("páginas fixas: história, missão e instalações em /sobre; privacidade à parte", () => {
    expect(previewPath("pagina", { key: "historia" })).toBe("/sobre");
    expect(previewPath("pagina", { key: "missao" })).toBe("/sobre");
    expect(previewPath("pagina", { key: "instalacoes" })).toBe("/sobre");
    expect(previewPath("pagina", { key: "privacidade" })).toBe("/privacidade");
  });

  it("a apresentação e o resto não têm pré-visualização", () => {
    expect(previewPath("pagina", { key: "apresentacao" })).toBeNull();
    expect(previewPath("pagina", { key: "outra" })).toBeNull();
    expect(previewPath("noticia", { slug: "" })).toBeNull();
    expect(previewPath("noticia", { slug: null })).toBeNull();
  });

  it("o slug é codificado no endereço", () => {
    expect(previewPath("noticia", { slug: "a/../b" })).toBe("/noticias/a%2F..%2Fb");
  });
});

describe("isPreviewKind", () => {
  it("só aceita os quatro tipos", () => {
    expect(isPreviewKind("noticia")).toBe(true);
    expect(isPreviewKind("atividade")).toBe(false);
    expect(isPreviewKind(null)).toBe(false);
  });
});

describe("safeReturnPath", () => {
  it("aceita caminhos do próprio site", () => {
    expect(safeReturnPath("/noticias/festa")).toBe("/noticias/festa");
  });

  it("recusa endereços externos e volta ao início", () => {
    for (const bad of [
      "//evil.example",
      "https://evil.example",
      "/\\evil.example",
      // Os browsers apagam tabs e mudanças de linha: "/\t/x" passaria a "//x".
      "/\t/evil.example",
      "/\n/evil.example",
      "/\u0000/evil.example",
      "",
      null,
      "noticias",
    ]) {
      expect(safeReturnPath(bad)).toBe("/");
    }
  });
});
