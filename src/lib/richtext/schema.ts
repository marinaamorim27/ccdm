import { safeHref } from "@/lib/richtext/render";

/**
 * Validação, no servidor, do texto formatado enviado pelo editor. Reconstrói
 * o documento a partir de uma lista fechada de nós e marcas (os mesmos que o
 * site sabe mostrar) e nunca copia propriedades desconhecidas.
 */
export type RichTextMark =
  { type: "bold" } | { type: "italic" } | { type: "link"; attrs: { href: string } };
export type RichTextNode = {
  type: string;
  text?: string;
  attrs?: { level: 2 | 3 };
  marks?: RichTextMark[];
  content?: RichTextNode[];
};
export type RichTextDoc = { type: "doc"; content: RichTextNode[] };

export type RichTextResult = { ok: true; doc: RichTextDoc } | { ok: false; error: string };

const MAX_DEPTH = 20;
const MAX_BYTES = 300_000;
const BLOCKS = new Set([
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
]);

class InvalidRichText extends Error {}

function cleanMarks(value: unknown): RichTextMark[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw new InvalidRichText("Formatação inválida.");
  const marks: RichTextMark[] = [];
  for (const mark of value as { type?: unknown; attrs?: { href?: unknown } }[]) {
    if (mark?.type === "bold" || mark?.type === "italic") marks.push({ type: mark.type });
    else if (mark?.type === "link") {
      // Ligações com protocolos não permitidos perdem a marca; o texto fica.
      const href = safeHref(mark.attrs?.href);
      if (href) marks.push({ type: "link", attrs: { href } });
    } else throw new InvalidRichText("O texto tem formatação que o site não suporta.");
  }
  return marks.length > 0 ? marks : undefined;
}

function cleanNode(value: unknown, depth: number): RichTextNode {
  if (depth > MAX_DEPTH) throw new InvalidRichText("O texto tem demasiados níveis encaixados.");
  if (!value || typeof value !== "object") throw new InvalidRichText("Texto inválido.");
  const node = value as {
    type?: unknown;
    text?: unknown;
    attrs?: { level?: unknown };
    marks?: unknown;
    content?: unknown;
  };

  if (node.type === "text") {
    if (typeof node.text !== "string") throw new InvalidRichText("Texto inválido.");
    const marks = cleanMarks(node.marks);
    return marks ? { type: "text", text: node.text, marks } : { type: "text", text: node.text };
  }
  if (node.type === "hardBreak") return { type: "hardBreak" };
  if (typeof node.type !== "string" || !BLOCKS.has(node.type)) {
    throw new InvalidRichText("O texto tem elementos que o site não suporta.");
  }

  const out: RichTextNode = { type: node.type };
  if (node.type === "heading") {
    if (node.attrs?.level !== 2 && node.attrs?.level !== 3) {
      throw new InvalidRichText("Os títulos só podem ser de nível 2 ou 3.");
    }
    out.attrs = { level: node.attrs.level };
  }
  if (node.content !== undefined) {
    if (!Array.isArray(node.content)) throw new InvalidRichText("Texto inválido.");
    out.content = node.content.map((child) => cleanNode(child, depth + 1));
  }
  return out;
}

export function parseRichText(input: unknown): RichTextResult {
  const empty: RichTextDoc = { type: "doc", content: [] };
  let value = input;
  if (value === undefined || value === null || value === "") return { ok: true, doc: empty };
  if (typeof value === "string") {
    if (value.length > MAX_BYTES * 2) return { ok: false, error: "O texto é demasiado longo." };
    try {
      value = JSON.parse(value);
    } catch {
      return { ok: false, error: "Não foi possível ler o texto. Recarregue a página." };
    }
  }
  if (!value || typeof value !== "object") return { ok: false, error: "Texto inválido." };
  if (Object.keys(value).length === 0) return { ok: true, doc: empty };

  const root = value as { type?: unknown; content?: unknown };
  if (root.type !== "doc") return { ok: false, error: "Texto inválido." };
  try {
    const content = Array.isArray(root.content) ? root.content.map((n) => cleanNode(n, 1)) : [];
    const doc: RichTextDoc = { type: "doc", content };
    if (Buffer.byteLength(JSON.stringify(doc)) > MAX_BYTES) {
      return { ok: false, error: "O texto é demasiado longo." };
    }
    return { ok: true, doc };
  } catch (error) {
    if (error instanceof InvalidRichText) return { ok: false, error: error.message };
    throw error;
  }
}
