import { describe, expect, it } from "vitest";
import { parseRichText } from "@/lib/richtext/schema";

const text = (value: string, marks?: unknown[]) => ({
  type: "text",
  text: value,
  ...(marks ? { marks } : {}),
});
const para = (...content: unknown[]) => ({ type: "paragraph", content });
const doc = (...content: unknown[]) => ({ type: "doc", content });

describe("parseRichText", () => {
  it("documento vazio dá doc sem conteúdo", () => {
    for (const input of ["", null, undefined, {}]) {
      expect(parseRichText(input)).toEqual({ ok: true, doc: { type: "doc", content: [] } });
    }
  });

  it("aceita uma string JSON", () => {
    const result = parseRichText(JSON.stringify(doc(para(text("Olá")))));
    expect(result).toEqual({ ok: true, doc: doc(para(text("Olá"))) });
  });

  it("aceita um documento como o da notícia de exemplo, sem a ligação javascript:", () => {
    const input = doc(
      { type: "heading", attrs: { level: 2 }, content: [text("Resumo")] },
      para(
        text("Texto "),
        text("forte", [{ type: "bold" }]),
        text(" e "),
        text("itálico", [{ type: "italic" }]),
      ),
      {
        type: "bulletList",
        content: [{ type: "listItem", content: [para(text("Ponto"))] }],
      },
      { type: "blockquote", content: [para(text("Citação"), { type: "hardBreak" })] },
      para(
        text("Ligação de teste", [{ type: "link", attrs: { href: "javascript:alert(1)" } }]),
        text(" e "),
        text("sítio", [{ type: "link", attrs: { href: "https://exemplo.pt", target: "_blank" } }]),
      ),
    );
    const result = parseRichText(input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const last = result.doc.content[4];
    expect(last).toEqual(
      para(
        text("Ligação de teste"),
        text(" e "),
        text("sítio", [{ type: "link", attrs: { href: "https://exemplo.pt/" } }]),
      ),
    );
  });

  it("não copia propriedades desconhecidas", () => {
    const result = parseRichText(
      doc({ type: "paragraph", onclick: "x", content: [{ type: "text", text: "a", style: "x" }] }),
    );
    expect(result).toEqual({ ok: true, doc: doc(para(text("a"))) });
  });

  it("recusa nós desconhecidos", () => {
    expect(parseRichText(doc({ type: "image", attrs: { src: "https://x" } })).ok).toBe(false);
    expect(parseRichText(doc({ type: "codeBlock", content: [text("x")] })).ok).toBe(false);
  });

  it("recusa títulos de nível 1 ou 4", () => {
    expect(
      parseRichText(doc({ type: "heading", attrs: { level: 1 }, content: [text("a")] })).ok,
    ).toBe(false);
    expect(
      parseRichText(doc({ type: "heading", attrs: { level: 4 }, content: [text("a")] })).ok,
    ).toBe(false);
  });

  it("recusa marcas desconhecidas", () => {
    expect(parseRichText(doc(para(text("a", [{ type: "strike" }])))).ok).toBe(false);
  });

  it("recusa profundidade 21", () => {
    let node: unknown = para(text("fundo"));
    for (let i = 0; i < 20; i++) node = { type: "blockquote", content: [node] };
    expect(parseRichText(doc(node)).ok).toBe(false);
  });

  it("recusa documentos demasiado grandes e JSON inválido", () => {
    expect(parseRichText(doc(para(text("a".repeat(300_001))))).ok).toBe(false);
    expect(parseRichText("{não é json").ok).toBe(false);
    expect(parseRichText({ type: "paragraph" }).ok).toBe(false);
  });
});
