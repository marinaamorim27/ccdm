import type { DisplayStatus } from "@/lib/admin/status";

/** Itens por página nas listas do painel. */
export const ADMIN_PER_PAGE = 20;

/** Escapa os carateres especiais de um padrão `ilike`. */
export const escapeLike = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`);

type Param = string | string[] | undefined;
export const textParam = (value: Param, max = 100) =>
  typeof value === "string" ? value.slice(0, max).trim() : "";

export const pageParam = (value: Param) =>
  Math.min(Math.max(Number.parseInt(textParam(value), 10) || 1, 1), 10_000);

const DISPLAY_STATUSES: readonly DisplayStatus[] = [
  "rascunho",
  "retirado",
  "agendado",
  "publicado",
];
export const statusParam = (value: Param): DisplayStatus | "" => {
  const text = textParam(value);
  return DISPLAY_STATUSES.includes(text as DisplayStatus) ? (text as DisplayStatus) : "";
};

/**
 * Filtro PostgREST (`or`) equivalente a cada estado mostrado, para tabelas
 * com `status` e `published_at` (ver displayStatus).
 */
export function displayStatusFilter(status: DisplayStatus, now: Date): string {
  const at = `"${now.toISOString()}"`;
  switch (status) {
    case "rascunho":
      return "and(status.eq.draft,published_at.is.null)";
    case "retirado":
      return "status.eq.archived,and(status.eq.draft,published_at.not.is.null)";
    case "agendado":
      return `and(status.eq.published,published_at.gt.${at})`;
    case "publicado":
      return `and(status.eq.published,published_at.lte.${at})`;
  }
}
