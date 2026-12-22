import "server-only";
import type { Db } from "@/lib/admin/media/types";
import { orderValues, reorder, type Direction } from "@/lib/admin/order";

export type OrderedTable = "activities" | "teams" | "activity_staff" | "board_members";

/**
 * Sobe ou desce uma linha dentro do seu grupo (por exemplo, as equipas de uma
 * atividade) e regrava a ordem do grupo inteiro. Usa a sessão do utilizador:
 * se o RLS recusar a escrita, devolve "denied".
 */
export async function moveRow(
  supabase: Db,
  table: OrderedTable,
  groupFilter: { column: string; value: string } | null,
  id: string,
  direction: Direction,
): Promise<"ok" | "denied" | "noop"> {
  let query = supabase.from(table).select("id");
  if (groupFilter) query = query.eq(groupFilter.column, groupFilter.value);
  const { data, error } = await query.order("sort_order").order("created_at").order("id");
  if (error) throw new Error("Não foi possível ler a ordem.");
  const next = reorder(
    (data ?? []).map((row) => row.id),
    id,
    direction,
  );
  if (!next) return "noop";
  for (const row of orderValues(next)) {
    const { data: updated, error: updateError } = await supabase
      .from(table)
      .update({ sort_order: row.sort_order })
      .eq("id", row.id)
      .select("id");
    if (updateError) throw new Error("Não foi possível gravar a ordem.");
    if (!updated || updated.length === 0) return "denied";
  }
  return "ok";
}
