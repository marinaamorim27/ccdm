import "server-only";
import {
  adminHref,
  isAuditedTable,
  type AuditAction,
  type AuditedTable,
} from "@/lib/admin/history/labels";
import type { Db } from "@/lib/admin/media/types";

export const HISTORY_PER_PAGE = 50;

export type HistoryItem = {
  id: number;
  createdAt: string;
  /** Nome de quem fez, "Sistema" ou "Conta removida". */
  actor: string;
  action: AuditAction;
  table: AuditedTable;
  label: string | null;
  changes: Record<string, unknown>;
  /** Ligação para o painel, só quando o conteúdo ainda existe. */
  href: string | null;
};

const UNNAMED = "Membro da equipa sem nome";

/** `actor`: o id de uma pessoa, "sistema" ou vazio (todas). */
export async function listHistory(
  supabase: Db,
  { page, actor, table }: { page: number; actor: string; table: AuditedTable | "" },
): Promise<{ items: HistoryItem[]; totalPages: number }> {
  let query = supabase
    .from("audit_logs")
    .select(
      "id, action, table_name, record_id, record_label, changes, created_at, actor_id, actor_role, actor:profiles!audit_logs_actor_id_fkey(full_name)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * HISTORY_PER_PAGE, page * HISTORY_PER_PAGE - 1);
  if (actor === "sistema") query = query.is("actor_id", null);
  else if (actor) query = query.eq("actor_id", actor);
  if (table) query = query.eq("table_name", table);
  const { data, count, error } = await query;
  if (error) {
    if (error.code === "PGRST103") return { items: [], totalPages: 1 };
    throw new Error("Não foi possível ler o histórico.");
  }

  const rows = (data ?? []).filter((row) => isAuditedTable(row.table_name));
  const existing = await existingRecords(
    supabase,
    rows.map((row) => ({ table: row.table_name as AuditedTable, id: row.record_id })),
  );
  return {
    items: rows.map((row) => {
      const table = row.table_name as AuditedTable;
      const exists = existing.has(`${table}:${row.record_id}`);
      return {
        id: row.id,
        createdAt: row.created_at,
        actor: row.actor_id
          ? row.actor?.full_name || UNNAMED
          : row.actor_role
            ? "Conta removida"
            : "Sistema",
        action: row.action,
        table,
        label: row.record_label,
        changes:
          row.changes && typeof row.changes === "object" && !Array.isArray(row.changes)
            ? (row.changes as Record<string, unknown>)
            : {},
        href: exists ? adminHref(table, row.record_id) : null,
      };
    }),
    totalPages: Math.max(1, Math.ceil((count ?? 0) / HISTORY_PER_PAGE)),
  };
}

/** Quais destes conteúdos ainda existem (só os que têm página no painel). */
async function existingRecords(
  supabase: Db,
  records: { table: AuditedTable; id: string }[],
): Promise<Set<string>> {
  const byTable = new Map<AuditedTable, Set<string>>();
  for (const { table, id } of records) {
    if (!adminHref(table, id)) continue;
    byTable.set(table, (byTable.get(table) ?? new Set()).add(id));
  }
  const found = new Set<string>();
  await Promise.all(
    [...byTable].map(async ([table, ids]) => {
      const { data } = await supabase
        .from(table)
        .select("id")
        .in("id", [...ids]);
      for (const row of (data ?? []) as unknown as { id: string }[])
        found.add(`${table}:${row.id}`);
    }),
  );
  return found;
}

/** Pessoas da equipa, para o filtro. */
export async function historyActors(supabase: Db): Promise<{ value: string; label: string }[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name")
    .order("full_name");
  if (error) throw new Error("Não foi possível ler a equipa.");
  return (data ?? []).map((row) => ({ value: row.id, label: row.full_name || UNNAMED }));
}
