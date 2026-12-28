import "server-only";
import type { Db } from "@/lib/admin/media/types";
import { orderValues, reorder, type Direction } from "@/lib/admin/order";

export type OrderedTable =
  | "activities"
  | "teams"
  | "activity_staff"
  | "activity_sections"
  | "activity_section_items"
  | "board_members"
  | "contact_information";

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
  return writeOrder(supabase, table, next);
}

/** Grava `sort_order` em dezenas pela ordem dada. */
export async function writeOrder(
  supabase: Db,
  table: OrderedTable,
  ids: string[],
): Promise<"ok" | "denied"> {
  for (const row of orderValues(ids)) {
    const { data: updated, error } = await supabase
      .from(table)
      .update({ sort_order: row.sort_order })
      .eq("id", row.id)
      .select("id");
    if (error) throw new Error("Não foi possível gravar a ordem.");
    if (!updated || updated.length === 0) return "denied";
  }
  return "ok";
}

/** Grava a posição (10, 20, 30…) das fotografias de uma galeria pela ordem dada. */
export async function writeGalleryOrder(
  supabase: Db,
  galleryId: string,
  mediaIds: string[],
): Promise<"ok" | "denied"> {
  for (const row of orderValues(mediaIds)) {
    const { data: updated, error } = await supabase
      .from("gallery_items")
      .update({ position: row.sort_order })
      .eq("gallery_id", galleryId)
      .eq("media_id", row.id)
      .select("media_id");
    if (error) throw new Error("Não foi possível gravar a ordem.");
    if (!updated || updated.length === 0) return "denied";
  }
  return "ok";
}
