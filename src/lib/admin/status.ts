export type ContentStatus = "draft" | "published" | "archived";
export type DisplayStatus = "rascunho" | "retirado" | "agendado" | "publicado";

export const DISPLAY_STATUS_LABEL: Record<DisplayStatus, string> = {
  rascunho: "Rascunho",
  retirado: "Retirado",
  agendado: "Agendado",
  publicado: "Publicado",
};

/**
 * Estado tal como a direção o entende. Um rascunho com data de publicação já
 * esteve no site (foi retirado); um conteúdo publicado com data futura está
 * agendado.
 */
export function displayStatus(
  status: ContentStatus,
  publishedAt: string | null,
  now: Date,
): DisplayStatus {
  if (status === "archived") return "retirado";
  if (status === "draft") return publishedAt ? "retirado" : "rascunho";
  if (publishedAt && new Date(publishedAt).getTime() > now.getTime()) return "agendado";
  return "publicado";
}
