"use server";

import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { refreshTags } from "@/lib/admin/cache";
import { CHECK_FIELDS, readUuid, type EntityFormState } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import { syncMediaVisibility } from "@/lib/admin/media/visibility";
import { DELETE_DENIED, SAVE_FAILED } from "@/lib/admin/messages";
import { parsePersonForm, type PersonValues } from "@/lib/admin/people/schema";
import { createClient } from "@/lib/supabase/server";

export type PersonFormState = EntityFormState<PersonValues>;

/** Cria ou atualiza uma pessoa (só a direção). */
export async function savePerson(_: PersonFormState, fd: FormData): Promise<PersonFormState> {
  const parsed = parsePersonForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): PersonFormState => ({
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
  let previousPhoto: string | null = null;
  if (id) {
    const { data, error } = await supabase
      .from("people")
      .select("photo_media_id")
      .eq("id", id)
      .maybeSingle();
    if (error) return fail(SAVE_FAILED);
    if (!data) return fail("Esta pessoa já não existe.");
    previousPhoto = data.photo_media_id;
  }

  const result = id
    ? await supabase.from("people").update(parsed.data).eq("id", id).select("id").maybeSingle()
    : await supabase.from("people").insert(parsed.data).select("id").single();
  if (result.error || !result.data) return fail(SAVE_FAILED);

  // A fotografia é pública só enquanto a pessoa autorizar aparecer no site.
  await syncMediaVisibility(supabase, [previousPhoto, parsed.data.photo_media_id]);
  refreshTags("board", "activities");

  if (!id) redirect(`/admin/pessoas/${result.data.id}?guardado=1`);
  return { status: "saved", message: "Guardado.", values };
}

/** Elimina uma pessoa; sai também da direção e dos responsáveis (só a direção). */
export async function deletePerson(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("direcao");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readUuid(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("people")
    .select("photo_media_id")
    .eq("id", id)
    .maybeSingle();
  const { data, error } = await supabase.from("people").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: DELETE_DENIED };

  await syncMediaVisibility(supabase, [before?.photo_media_id]);
  refreshTags("board", "activities");
  redirect("/admin/pessoas?eliminada=1");
}
