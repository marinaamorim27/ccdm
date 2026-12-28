"use server";

import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { boardRows } from "@/lib/admin/board/queries";
import {
  boardSequence,
  moveInBoard,
  parseBoardMemberForm,
  type BoardMemberValues,
} from "@/lib/admin/board/schema";
import { refreshTags } from "@/lib/admin/cache";
import { CHECK_FIELDS, readUuid, type EntityFormState } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import { DELETE_DENIED, SAVE_FAILED } from "@/lib/admin/messages";
import { parseDirection } from "@/lib/admin/order";
import { writeOrder } from "@/lib/admin/order-db";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type BoardMemberFormState = EntityFormState<BoardMemberValues>;

const BOARD_PATH = "/admin/direcao";
const ALREADY_IN_TERM = "Esta pessoa já faz parte deste mandato.";

/** Acrescenta ou altera um membro da direção (só a direção). */
export async function saveBoardMember(
  _: BoardMemberFormState,
  fd: FormData,
): Promise<BoardMemberFormState> {
  const parsed = parseBoardMemberForm(fd);
  const { values } = parsed;
  const fail = (
    message: string,
    fieldErrors: Record<string, string> = {},
  ): BoardMemberFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });

  const guard = await actionGuard("direcao");
  if (!guard.ok) return fail(guard.message);
  if (!parsed.ok) return fail(CHECK_FIELDS, parsed.fieldErrors);
  const id = readUuid(fd);
  if (fd.get("id") && !id) return fail(SAVE_FAILED);

  const supabase = await createClient();
  // A lista já esconde quem está no mandato; isto apanha listas desatualizadas.
  const { data: same, error: readError } = await supabase
    .from("board_members")
    .select("id")
    .eq("person_id", parsed.data.person_id)
    .eq("term_label", parsed.data.term_label);
  if (readError) return fail(SAVE_FAILED);
  if (same.some((row) => row.id !== id)) return fail(CHECK_FIELDS, { person_id: ALREADY_IN_TERM });

  const result = id
    ? await supabase
        .from("board_members")
        .update(parsed.data)
        .eq("id", id)
        .select("id")
        .maybeSingle()
    : await supabase
        .from("board_members")
        .insert({ ...parsed.data, sort_order: 1_000_000 })
        .select("id")
        .single();
  if (result.error || !result.data) return fail(SAVE_FAILED);

  // Mantém os membros de cada mandato seguidos (um membro novo fica no fim do seu mandato).
  if (
    (await writeOrder(supabase, "board_members", boardSequence(await boardRows(supabase)))) !== "ok"
  )
    return fail(SAVE_FAILED);
  refreshTags("board");
  if (!id) redirect(`${BOARD_PATH}?guardado=1`);
  return { status: "saved", message: "Guardado.", values };
}

/** Tira um membro da direção; a pessoa continua registada (só a direção). */
export async function deleteBoardMember(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("direcao");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readUuid(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };
  const supabase = await createClient();
  const { data, error } = await supabase.from("board_members").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: DELETE_DENIED };
  refreshTags("board");
  redirect(`${BOARD_PATH}?eliminado=1`);
}

/** "Subir" e "Descer" dentro do mandato. */
export async function moveBoardMember(fd: FormData): Promise<void> {
  await requireStaff("direcao");
  const id = readUuid(fd);
  const direction = parseDirection(fd.get("direction"));
  if (id && direction) {
    const supabase = await createClient();
    const next = moveInBoard(await boardRows(supabase), id, direction);
    if (next) await writeOrder(supabase, "board_members", next);
    refreshTags("board");
  }
  redirect(BOARD_PATH);
}
