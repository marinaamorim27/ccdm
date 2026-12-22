"use server";

import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { refreshActivity } from "@/lib/admin/activities/children";
import { publicationPatch } from "@/lib/admin/content-form";
import { CHECK_FIELDS, readUuid, type EntityFormState } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import type { Db } from "@/lib/admin/media/types";
import { DELETE_DENIED, SAVE_FAILED } from "@/lib/admin/messages";
import { parseResultForm, type ResultValues } from "@/lib/admin/results/schema";
import { createClient } from "@/lib/supabase/server";

export type ResultFormState = EntityFormState<ResultValues>;

const SAVED = { save: "Guardado.", publish: "Publicado.", unpublish: "Retirado do site." };

async function teamActivity(supabase: Db, teamId: string): Promise<string | null> {
  const { data } = await supabase
    .from("teams")
    .select("activity_id")
    .eq("id", teamId)
    .maybeSingle();
  return data?.activity_id ?? null;
}

/** Regista ou altera um resultado (editores e direção). */
export async function saveResult(_: ResultFormState, fd: FormData): Promise<ResultFormState> {
  const parsed = parseResultForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): ResultFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });
  const guard = await actionGuard("editor");
  if (!guard.ok) return fail(guard.message);
  if (!parsed.ok) return fail(CHECK_FIELDS, parsed.fieldErrors);
  const id = readUuid(fd);
  if (fd.get("id") && !id) return fail(SAVE_FAILED);

  const supabase = await createClient();
  const activityId = await teamActivity(supabase, parsed.data.team_id);
  if (!activityId) return fail(CHECK_FIELDS, { team_id: "Escolha a equipa." });

  let current: {
    team_id: string;
    status: "draft" | "published" | "archived";
    published_at: string | null;
  } | null = null;
  if (id) {
    const { data } = await supabase
      .from("results")
      .select("team_id, status, published_at")
      .eq("id", id)
      .maybeSingle();
    if (!data) return fail("Este resultado já não existe.");
    current = data;
  }

  const row = { ...parsed.data, ...publicationPatch(parsed.intent, current, null, new Date()) };
  const result = id
    ? await supabase.from("results").update(row).eq("id", id).select("id").maybeSingle()
    : await supabase.from("results").insert(row).select("id").single();
  if (result.error || !result.data) return fail(SAVE_FAILED);

  await refreshActivity(supabase, activityId);
  if (current && current.team_id !== parsed.data.team_id) {
    const previous = await teamActivity(supabase, current.team_id);
    if (previous && previous !== activityId) await refreshActivity(supabase, previous);
  }
  if (!id) redirect(`/admin/resultados/${result.data.id}?guardado=${parsed.intent}`);
  return { status: "saved", message: SAVED[parsed.intent], values };
}

/** Elimina um resultado (o RLS só deixa o autor ou a direção). */
export async function deleteResult(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readUuid(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };
  const supabase = await createClient();
  const { data: before } = await supabase
    .from("results")
    .select("team_id")
    .eq("id", id)
    .maybeSingle();
  const activityId = before ? await teamActivity(supabase, before.team_id) : null;
  const { data, error } = await supabase.from("results").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: DELETE_DENIED };
  if (activityId) await refreshActivity(supabase, activityId);
  redirect("/admin/resultados?eliminado=1");
}
