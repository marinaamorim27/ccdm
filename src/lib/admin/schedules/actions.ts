"use server";

import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { activityPath, parentActivity, refreshActivity } from "@/lib/admin/activities/children";
import { publicationPatch } from "@/lib/admin/content-form";
import { CHECK_FIELDS, readUuid, type EntityFormState } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import { DELETE_DENIED, SAVE_FAILED } from "@/lib/admin/messages";
import { parseScheduleForm, type ScheduleValues } from "@/lib/admin/schedules/schema";
import { createClient } from "@/lib/supabase/server";

export type ScheduleFormState = EntityFormState<ScheduleValues>;

const SAVED = { save: "Guardado.", publish: "Publicado.", unpublish: "Retirado do site." };

/** Acrescenta ou altera um horário (editores e direção). */
export async function saveSchedule(_: ScheduleFormState, fd: FormData): Promise<ScheduleFormState> {
  const parsed = parseScheduleForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): ScheduleFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });
  const guard = await actionGuard("editor");
  if (!guard.ok) return fail(guard.message);
  if (!parsed.ok) return fail(CHECK_FIELDS, parsed.fieldErrors);
  const id = readUuid(fd);
  const activityId = readUuid(fd, "activity_id");
  if ((fd.get("id") && !id) || (!id && !activityId)) return fail(SAVE_FAILED);

  const supabase = await createClient();
  if (id) {
    const { data: current } = await supabase
      .from("schedules")
      .select("activity_id, status, published_at")
      .eq("id", id)
      .maybeSingle();
    if (!current) return fail("Este horário já não existe.");
    const { data, error } = await supabase
      .from("schedules")
      .update({ ...parsed.data, ...publicationPatch(parsed.intent, current, null, new Date()) })
      .eq("id", id)
      .select("id");
    if (error || !data?.length) return fail(SAVE_FAILED);
    await refreshActivity(supabase, current.activity_id);
    return { status: "saved", message: SAVED[parsed.intent], values };
  }
  const { error } = await supabase.from("schedules").insert({
    ...parsed.data,
    activity_id: activityId!,
    ...publicationPatch(parsed.intent, null, null, new Date()),
  });
  if (error) return fail(SAVE_FAILED);
  await refreshActivity(supabase, activityId!);
  redirect(`${activityPath(activityId!)}?acrescentado=horario#horarios`);
}

/** Elimina um horário (o RLS só deixa o autor ou a direção). */
export async function deleteSchedule(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readUuid(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };
  const supabase = await createClient();
  const parent = await parentActivity(supabase, "schedules", id);
  const { data, error } = await supabase.from("schedules").delete().eq("id", id).select("id");
  if (error || !data?.length || !parent) return { status: "error", message: DELETE_DENIED };
  await refreshActivity(supabase, parent);
  redirect(`${activityPath(parent)}?eliminado=horario#horarios`);
}
