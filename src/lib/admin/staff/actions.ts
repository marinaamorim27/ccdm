"use server";

import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { activityPath, parentActivity, refreshActivity } from "@/lib/admin/activities/children";
import { CHECK_FIELDS, readUuid, type EntityFormState } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import { DELETE_DENIED, SAVE_FAILED } from "@/lib/admin/messages";
import { parseDirection } from "@/lib/admin/order";
import { moveRow } from "@/lib/admin/order-db";
import { parseStaffForm, type StaffValues } from "@/lib/admin/staff/schema";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type StaffFormState = EntityFormState<StaffValues>;

const DUPLICATE = "Esta pessoa já tem esta função nesta atividade.";

/** Acrescenta ou altera um responsável de uma atividade (só a direção). */
export async function saveStaff(_: StaffFormState, fd: FormData): Promise<StaffFormState> {
  const parsed = parseStaffForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): StaffFormState => ({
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
    const parent = await parentActivity(supabase, "activity_staff", id);
    if (!parent) return fail("Este responsável já não existe.");
    const { data, error } = await supabase
      .from("activity_staff")
      .update(parsed.data)
      .eq("id", id)
      .select("id");
    if (error?.code === "23505") return fail(DUPLICATE, { role_label: DUPLICATE });
    if (error || !data?.length) return fail(SAVE_FAILED);
    await refreshActivity(supabase, parent);
    return { status: "saved", message: "Guardado.", values };
  }
  const { error } = await supabase
    .from("activity_staff")
    .insert({ ...parsed.data, activity_id: activityId!, sort_order: 1_000_000 });
  if (error?.code === "23505") return fail(DUPLICATE, { role_label: DUPLICATE });
  if (error) return fail(SAVE_FAILED);
  await refreshActivity(supabase, activityId!);
  redirect(`${activityPath(activityId!)}?acrescentado=responsavel#responsaveis`);
}

/** Tira um responsável da atividade; a pessoa continua registada (só a direção). */
export async function deleteStaff(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("direcao");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readUuid(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };
  const supabase = await createClient();
  const parent = await parentActivity(supabase, "activity_staff", id);
  const { data, error } = await supabase.from("activity_staff").delete().eq("id", id).select("id");
  if (error || !data?.length || !parent) return { status: "error", message: DELETE_DENIED };
  await refreshActivity(supabase, parent);
  redirect(`${activityPath(parent)}?eliminado=responsavel#responsaveis`);
}

/** "Subir" e "Descer" nos responsáveis de uma atividade (só a direção). */
export async function moveStaff(fd: FormData): Promise<void> {
  await requireStaff("direcao");
  const id = readUuid(fd);
  const direction = parseDirection(fd.get("direction"));
  const supabase = await createClient();
  const parent = id ? await parentActivity(supabase, "activity_staff", id) : null;
  if (!id || !direction || !parent) redirect("/admin/atividades");
  await moveRow(
    supabase,
    "activity_staff",
    { column: "activity_id", value: parent },
    id,
    direction,
  );
  await refreshActivity(supabase, parent);
  redirect(`${activityPath(parent)}#responsaveis`);
}
