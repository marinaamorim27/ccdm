import { z } from "@/lib/zod";
import { parseWith, requiredId, requiredText } from "@/lib/admin/fields";
import { reorder, type Direction } from "@/lib/admin/order";

export const BOARD_FIELDS = ["person_id", "position", "term_label"] as const;
export type BoardMemberValues = Record<(typeof BOARD_FIELDS)[number], string>;

export const boardMemberSchema = z.object({
  person_id: requiredId("Escolha a pessoa."),
  position: requiredText(100, "Escreva o cargo.", "O cargo tem no máximo 100 caracteres."),
  term_label: requiredText(50, "Escreva o mandato.", "O mandato tem no máximo 50 caracteres."),
});

export function parseBoardMemberForm(fd: FormData) {
  return parseWith(boardMemberSchema, fd, BOARD_FIELDS);
}

/** Mandato proposto para um membro novo: o do último grupo. */
export function latestTerm(groups: { term: string }[]): string {
  return groups.at(-1)?.term ?? "";
}

type Ordered = { id: string; term_label: string };

/** Membros agrupados por mandato, pela ordem do primeiro membro de cada mandato. */
export function groupBoard(rows: Ordered[]): { term: string; ids: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const row of rows)
    groups.set(row.term_label, [...(groups.get(row.term_label) ?? []), row.id]);
  return [...groups].map(([term, ids]) => ({ term, ids }));
}

/** Ordem completa (mandatos seguidos) depois de agrupar. */
export function boardSequence(rows: Ordered[]): string[] {
  return groupBoard(rows).flatMap((group) => group.ids);
}

/** Nova ordem completa depois de subir ou descer um membro dentro do seu mandato. */
export function moveInBoard(rows: Ordered[], id: string, direction: Direction): string[] | null {
  const groups = groupBoard(rows);
  const group = groups.find((g) => g.ids.includes(id));
  if (!group) return null;
  const moved = reorder(group.ids, id, direction);
  if (!moved) return null;
  return groups.flatMap((g) => (g === group ? moved : g.ids));
}
