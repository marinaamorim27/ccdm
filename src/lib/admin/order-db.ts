import "server-only";
import type { Db } from "@/lib/admin/media/types";
import { orderChanges, reorder, type Direction } from "@/lib/admin/order";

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
 * atividade) e grava as linhas cuja ordem muda. Usa a sessão do utilizador:
 * se o RLS recusar a escrita, devolve "denied".
 */
export async function moveRow(
  supabase: Db,
  table: OrderedTable,
  groupFilter: { column: string; value: string } | null,
  id: string,
  direction: Direction,
): Promise<"ok" | "denied" | "noop"> {
  let query = supabase.from(table).select("id, sort_order");
  if (groupFilter) query = query.eq(groupFilter.column, groupFilter.value);
  const { data, error } = await query.order("sort_order").order("created_at").order("id");
  if (error) throw new Error("Não foi possível ler a ordem.");
  const next = reorder(
    (data ?? []).map((row) => row.id),
    id,
    direction,
  );
  if (!next) return "noop";
  return writeOrder(supabase, table, data ?? [], next);
}

type Write = PromiseLike<{ data: unknown[] | null; error: unknown }>;

/** Espera por todas as gravações; "denied" se o RLS recusar alguma. */
async function writeAll(writes: Write[]): Promise<"ok" | "denied"> {
  const results = await Promise.all(writes);
  if (results.some((result) => result.error)) throw new Error("Não foi possível gravar a ordem.");
  return results.some((result) => !result.data?.length) ? "denied" : "ok";
}

/** Grava `sort_order` em dezenas pela ordem dada, só nas linhas que mudam. */
export async function writeOrder(
  supabase: Db,
  table: OrderedTable,
  current: { id: string; sort_order: number }[],
  ids: string[],
): Promise<"ok" | "denied"> {
  return writeAll(
    orderChanges(current, ids).map((row) =>
      supabase.from(table).update({ sort_order: row.sort_order }).eq("id", row.id).select("id"),
    ),
  );
}

/** Grava a posição (10, 20, 30…) das fotografias de uma galeria pela ordem dada. */
export async function writeGalleryOrder(
  supabase: Db,
  galleryId: string,
  mediaIds: string[],
): Promise<"ok" | "denied"> {
  const { data, error } = await supabase
    .from("gallery_items")
    .select("media_id, position")
    .eq("gallery_id", galleryId);
  if (error) throw new Error("Não foi possível ler a ordem.");
  const current = data.map((row) => ({ id: row.media_id, sort_order: row.position }));
  return writeAll(
    orderChanges(current, mediaIds).map((row) =>
      supabase
        .from("gallery_items")
        .update({ position: row.sort_order })
        .eq("gallery_id", galleryId)
        .eq("media_id", row.id)
        .select("media_id"),
    ),
  );
}
