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

/** Caminho de regresso seguro: só endereços do próprio site. */
export function safeReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  if (value.startsWith("//") || value.startsWith("/\\")) return "/";
  return value;
}
