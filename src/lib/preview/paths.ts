/** Conteúdos com rascunho que se podem pré-visualizar no site. */
export const PREVIEW_KINDS = ["noticia", "evento", "galeria", "pagina"] as const;
export type PreviewKind = (typeof PREVIEW_KINDS)[number];

export function isPreviewKind(value: unknown): value is PreviewKind {
  return typeof value === "string" && (PREVIEW_KINDS as readonly string[]).includes(value);
}

/** Páginas fixas e o endereço do site onde aparecem. A "apresentacao" só aparece na página inicial quando não há eventos nem notícias, por isso não tem pré-visualização. */
const PAGE_PATHS: Record<string, string> = {
  historia: "/sobre",
  missao: "/sobre",
  instalacoes: "/sobre",
  privacidade: "/privacidade",
};

const PREFIX: Record<Exclude<PreviewKind, "pagina">, string> = {
  noticia: "/noticias",
  evento: "/agenda",
  galeria: "/galeria",
};

/** Endereço público a abrir em pré-visualização, calculado a partir da base de dados. */
export function previewPath(
  kind: PreviewKind,
  row: { slug?: string | null; key?: string | null },
): string | null {
  if (kind === "pagina") return (row.key && PAGE_PATHS[row.key]) || null;
  if (!row.slug) return null;
  return `${PREFIX[kind]}/${encodeURIComponent(row.slug)}`;
}

/**
 * Caminho de regresso seguro: só endereços do próprio site. Recusa barras
 * invertidas e caracteres de controlo (os browsers apagam tabs e mudanças de
 * linha, e "/\t/x" passaria a "//x", outro site).
 */
export function safeReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  if (value.startsWith("//") || value.includes("\\")) return "/";
  for (const char of value) {
    const code = char.charCodeAt(0);
    if (code < 0x20 || code === 0x7f) return "/";
  }
  const base = "http://ccdm.invalid";
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return "/";
  }
  if (url.origin !== base) return "/";
  return `${url.pathname}${url.search}${url.hash}`;
}
