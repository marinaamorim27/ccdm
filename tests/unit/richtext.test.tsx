import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RichTextView } from "@/lib/richtext/render";

const html = (doc: unknown) => renderToStaticMarkup(<RichTextView doc={doc} />);

const paragraph = (content: unknown[]) => ({
  type: "doc",
  content: [{ type: "paragraph", content }],
});

describe("RichTextView", () => {
  it("escapa HTML no texto e recusa ligações javascript:", () => {
    const out = html(
      paragraph([
        {
          type: "text",
          text: "<b>x</b>",
          marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
        },
      ]),
    );
    expect(out).not.toContain("<a");
    expect(out).not.toContain("<b>");
    expect(out).toContain("&lt;b&gt;x&lt;/b&gt;");
  });

  it("cria ligações https: seguras e mailto:", () => {
    const out = html(
      paragraph([
        {
          type: "text",
          text: "site",
          marks: [{ type: "link", attrs: { href: "https://exemplo.pt/" } }],
        },
        {
          type: "text",
          text: "email",
          marks: [{ type: "link", attrs: { href: "mailto:a@b.pt" } }],
        },
      ]),
    );
    expect(out).toContain(
      '<a href="https://exemplo.pt/" rel="noopener noreferrer" target="_blank">site</a>',
    );
    expect(out).toContain('<a href="mailto:a@b.pt">email</a>');
  });

  it("ignora nós desconhecidos e imagens", () => {
    const out = html({
      type: "doc",
      content: [
        { type: "script", text: "alert(1)" },
        { type: "image", attrs: { src: "x" } },
      ],
    });
    expect(out).toBe("");
  });

  it("título de nível 1 passa a h2 e níveis acima de 4 ficam h4", () => {
    const out = html({
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "A" }] },
        { type: "heading", attrs: { level: 6 }, content: [{ type: "text", text: "B" }] },
      ],
    });
    expect(out).toBe("<h2>A</h2><h4>B</h4>");
  });

  it("listas, citações, negrito, itálico e quebras de linha", () => {
    const out = html({
      type: "doc",
      content: [
        {
          type: "bulletList",
          content: [
            { type: "listItem", content: [paragraph([{ type: "text", text: "um" }]).content[0]] },
          ],
        },
        {
          type: "orderedList",
          content: [
            { type: "listItem", content: [paragraph([{ type: "text", text: "dois" }]).content[0]] },
          ],
        },
        { type: "blockquote", content: [paragraph([{ type: "text", text: "c" }]).content[0]] },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "n", marks: [{ type: "bold" }, { type: "italic" }] },
            { type: "hardBreak" },
            { type: "text", text: "f" },
          ],
        },
      ],
    });
    expect(out).toBe(
      "<ul><li><p>um</p></li></ul><ol><li><p>dois</p></li></ol><blockquote><p>c</p></blockquote><p><em><strong>n</strong></em><br/>f</p>",
    );
  });

  it("documento vazio ou inválido não mostra nada", () => {
    expect(html(null)).toBe("");
    expect(html({})).toBe("");
    expect(html("texto")).toBe("");
  });
});
