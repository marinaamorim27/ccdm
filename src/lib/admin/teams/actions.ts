"use server";

import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { activityPath, parentActivity, refreshActivity } from "@/lib/admin/activities/children";
import { CHECK_FIELDS, readUuid, type EntityFormState } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import { DELETE_DENIED, SAVE_FAILED, TEAM_HAS_RESULTS } from "@/lib/admin/messages";
import { parseDirection } from "@/lib/admin/order";
import { moveRow } from "@/lib/admin/order-db";
import { hasResults } from "@/lib/admin/results/queries";
import { parseTeamForm, type TeamValues } from "@/lib/admin/teams/schema";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type TeamFormState = EntityFormState<TeamValues>;

/** Acrescenta ou altera uma equipa de uma atividade (só a direção). */
export async function saveTeam(_: TeamFormState, fd: FormData): Promise<TeamFormState> {
  const parsed = parseTeamForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): TeamFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });
  const guard = await actionGuard("direcao");
  if (!guard.ok) return fail(guard.message);
  if (!parsed.ok) return fail(CHECK_FIELDS, parsed.fieldErrors);
  const id = readUuid(fd);
  const activityId = readUuid(fd, "activity_id");
  if ((fd.get("id") && !id) || (!id && !activityId)) return fail(SAVE_FAILED);

  const supabase = await createClient();
  if (id) {
    const parent = await parentActivity(supabase, "teams", id);
    if (!parent) return fail("Esta equipa já não existe.");
    const { data, error } = await supabase
      .from("teams")
      .update(parsed.data)
      .eq("id", id)
      .select("id");
    if (error || !data?.length) return fail(SAVE_FAILED);
    await refreshActivity(supabase, parent);
    return { status: "saved", message: "Guardado.", values };
  }
  const { error } = await supabase
    .from("teams")
    .insert({ ...parsed.data, activity_id: activityId!, sort_order: 1_000_000 });
  if (error) return fail(SAVE_FAILED);
  await refreshActivity(supabase, activityId!);
  redirect(`${activityPath(activityId!)}?acrescentado=equipa#equipas`);
}

/** Elimina uma equipa sem resultados (só a direção). */
export async function deleteTeam(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("direcao");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readUuid(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };
  const supabase = await createClient();
  if (await hasResults(supabase, { teamId: id }))
    return { status: "error", message: TEAM_HAS_RESULTS };
  const parent = await parentActivity(supabase, "teams", id);
  const { data, error } = await supabase.from("teams").delete().eq("id", id).select("id");
  if (error || !data?.length || !parent) return { status: "error", message: DELETE_DENIED };
  await refreshActivity(supabase, parent);
  redirect(`${activityPath(parent)}?eliminado=equipa#equipas`);
}

/** "Subir" e "Descer" nas equipas de uma atividade (só a direção). */
export async function moveTeam(fd: FormData): Promise<void> {
  await requireStaff("direcao");
  const id = readUuid(fd);
  const direction = parseDirection(fd.get("direction"));
  const supabase = await createClient();
  const parent = id ? await parentActivity(supabase, "teams", id) : null;
  if (!id || !direction || !parent) redirect("/admin/atividades");
  await moveRow(supabase, "teams", { column: "activity_id", value: parent }, id, direction);
  await refreshActivity(supabase, parent);
  redirect(`${activityPath(parent)}#equipas`);
}
