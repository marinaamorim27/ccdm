import { Fragment, type ReactNode } from "react";

/**
 * Converte o JSON do editor (formato Tiptap/ProseMirror) em elementos React,
 * por uma lista de permissões. Não existe HTML livre: o texto é sempre
 * escapado pelo React, nós e marcas desconhecidos são ignorados e as ligações
 * só aceitam https: e mailto:.
 */
type RichMark = { type?: unknown; attrs?: { href?: unknown } };
type RichNode = {
  type?: unknown;
  text?: unknown;
  attrs?: { level?: unknown };
  marks?: unknown;
  content?: unknown;
};

const MAX_DEPTH = 20;

export function safeHref(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const href = value.trim();
  if (/^mailto:[^\s<>"]+@[^\s<>"]+$/i.test(href)) return href;
  try {
    const url = new URL(href);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function children(node: RichNode, depth: number): ReactNode[] {
  if (!Array.isArray(node.content) || depth > MAX_DEPTH) return [];
  return node.content.map((child, index) => (
    <Fragment key={index}>{renderNode(child as RichNode, depth + 1)}</Fragment>
  ));
}

function renderText(node: RichNode): ReactNode {
  if (typeof node.text !== "string") return null;
  let out: ReactNode = node.text;
  const marks = Array.isArray(node.marks) ? (node.marks as RichMark[]) : [];
  let link: string | null = null;
  for (const mark of marks) {
    if (mark?.type === "bold") out = <strong>{out}</strong>;
    else if (mark?.type === "italic") out = <em>{out}</em>;
    else if (mark?.type === "link") link = safeHref(mark.attrs?.href);
  }
  if (link === null) return out;
  return link.startsWith("mailto:") ? (
    <a href={link}>{out}</a>
  ) : (
    <a href={link} rel="noopener noreferrer" target="_blank">
      {out}
    </a>
  );
}

function renderNode(node: RichNode, depth: number): ReactNode {
  if (!node || typeof node !== "object") return null;
  switch (node.type) {
    case "text":
      return renderText(node);
    case "hardBreak":
      return <br />;
    case "paragraph":
      return <p>{children(node, depth)}</p>;
    case "heading": {
      const level = typeof node.attrs?.level === "number" ? node.attrs.level : 2;
      if (level <= 2) return <h2>{children(node, depth)}</h2>;
      if (level === 3) return <h3>{children(node, depth)}</h3>;
      return <h4>{children(node, depth)}</h4>;
    }
    case "bulletList":
      return <ul>{children(node, depth)}</ul>;
    case "orderedList":
      return <ol>{children(node, depth)}</ol>;
    case "listItem":
      return <li>{children(node, depth)}</li>;
    case "blockquote":
      return <blockquote>{children(node, depth)}</blockquote>;
    default:
      return null;
  }
}

export function RichTextView({ doc }: { doc: unknown }): ReactNode {
  if (!doc || typeof doc !== "object" || (doc as RichNode).type !== "doc") return null;
  return <>{children(doc as RichNode, 0)}</>;
}

/** Verdadeiro quando o documento tem algum texto visível. */
export function hasRichText(doc: unknown): boolean {
  const walk = (node: unknown, depth: number): boolean => {
    if (!node || typeof node !== "object" || depth > MAX_DEPTH) return false;
    const n = node as RichNode;
    if (n.type === "text" && typeof n.text === "string" && n.text.trim() !== "") return true;
    return Array.isArray(n.content) && n.content.some((c) => walk(c, depth + 1));
  };
  return walk(doc, 0);
}
