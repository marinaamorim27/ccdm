import "server-only";
import type { Db } from "@/lib/admin/media/types";

export type BoardMemberAdmin = {
  id: string;
  personId: string;
  personName: string;
  isPublic: boolean;
  position: string;
  termLabel: string;
};

export type BoardGroup = { term: string; members: BoardMemberAdmin[] };

/** Membros da direção agrupados por mandato, pela ordem definida. */
export async function listBoardAdmin(supabase: Db): Promise<BoardGroup[]> {
  const { data, error } = await supabase
    .from("board_members")
    .select(
      "id, position, term_label, person:people!board_members_person_id_fkey(id, name, is_public)",
    )
    .order("sort_order")
    .order("created_at")
    .order("id");
  if (error) throw new Error("Não foi possível ler a direção.");
  type Row = {
    id: string;
    position: string;
    term_label: string;
    person: { id: string; name: string; is_public: boolean } | null;
  };
  const groups = new Map<string, BoardMemberAdmin[]>();
  for (const row of (data ?? []) as unknown as Row[]) {
    if (!row.person) continue;
    const member: BoardMemberAdmin = {
      id: row.id,
      personId: row.person.id,
      personName: row.person.name,
      isPublic: row.person.is_public,
      position: row.position,
      termLabel: row.term_label,
    };
    groups.set(row.term_label, [...(groups.get(row.term_label) ?? []), member]);
  }
  return [...groups].map(([term, members]) => ({ term, members }));
}

/** Ordem atual (id e mandato) de todos os membros. */
export async function boardRows(
  supabase: Db,
): Promise<{ id: string; term_label: string; sort_order: number }[]> {
  const { data, error } = await supabase
    .from("board_members")
    .select("id, term_label, sort_order")
    .order("sort_order")
    .order("created_at")
    .order("id");
  if (error) throw new Error("Não foi possível ler a direção.");
  return data ?? [];
}
