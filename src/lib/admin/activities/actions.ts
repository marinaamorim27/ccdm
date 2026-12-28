"use server";

import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { parseActivityForm, type ActivityValues } from "@/lib/admin/activities/schema";
import { refreshTags } from "@/lib/admin/cache";
import {
  publicationPatch,
  savedNotice,
  savedPath,
  type ContentFormState,
} from "@/lib/admin/content-form";
import { CHECK_FIELDS, readUuid } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import { syncMediaVisibility } from "@/lib/admin/media/visibility";
import { ACTIVITY_HAS_RESULTS, DELETE_DENIED, SAVE_FAILED } from "@/lib/admin/messages";
import { parseDirection } from "@/lib/admin/order";
import { moveRow } from "@/lib/admin/order-db";
import { hasResults } from "@/lib/admin/results/queries";
import { slugFromTitle, slugInUse } from "@/lib/admin/slug-db";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type ActivityFormState =
  ContentFormState<ActivityValues> | { status: "saved"; message: string; values: ActivityValues };

const SLUG_TAKEN = "Este endereço já está a ser usado. Escolha outro.";

/** Cria ou atualiza uma atividade (só a direção); o botão carregado decide o estado. */
export async function saveActivity(_: ActivityFormState, fd: FormData): Promise<ActivityFormState> {
  const parsed = parseActivityForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): ActivityFormState => ({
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
  let current: {
    status: "draft" | "published" | "archived";
    published_at: string | null;
    slug: string;
    cover_media_id: string | null;
  } | null = null;
  if (id) {
    const { data, error } = await supabase
      .from("activities")
      .select("status, published_at, slug, cover_media_id")
      .eq("id", id)
      .maybeSingle();
    if (error) return fail(SAVE_FAILED);
    if (!data) return fail("Esta atividade já não existe.");
    current = data;
  }

  const { data } = parsed;
  let slug: string;
  if (data.slug && data.slug !== current?.slug) {
    if (await slugInUse(supabase, "activities", data.slug, id))
      return fail(SLUG_TAKEN, { slug: SLUG_TAKEN });
    slug = data.slug;
  } else {
    slug =
      current?.slug ?? (await slugFromTitle(supabase, "activities", data.name, "atividade", null));
  }

  const row = {
    name: data.name,
    category: data.category,
    operating_status: data.operating_status,
    summary: data.summary,
    body: data.body,
    location_id: data.location_id,
    cover_media_id: data.cover_media_id,
    slug,
    ...publicationPatch(parsed.intent, current, parsed.scheduleIso, new Date()),
  };

  const result = id
    ? await supabase.from("activities").update(row).eq("id", id).select("id").maybeSingle()
    : await supabase
        .from("activities")
        .insert({ ...row, sort_order: 1_000_000 })
        .select("id")
        .single();
  if (result.error?.code === "23505") return fail(SLUG_TAKEN, { slug: SLUG_TAKEN });
  if (result.error || !result.data) return fail(SAVE_FAILED);

  await syncMediaVisibility(supabase, [current?.cover_media_id, data.cover_media_id]);
  refreshTags("activities", `activity:${slug}`, ...(current ? [`activity:${current.slug}`] : []));

  // Ao editar, fica-se na mesma página: há mais coisas da atividade para tratar.
  if (id)
    return {
      status: "saved",
      message: parsed.intent === "save" ? "Guardado com sucesso." : savedNotice(parsed.intent)!,
      values,
    };
  redirect(savedPath("/admin/atividades", parsed.intent));
}

/** Elimina uma atividade sem resultados (só a direção). */
export async function deleteActivity(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("direcao");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readUuid(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };

  const supabase = await createClient();
  if (await hasResults(supabase, { activityId: id }))
    return { status: "error", message: ACTIVITY_HAS_RESULTS };
  const { data: before } = await supabase
    .from("activities")
    .select("slug, cover_media_id")
    .eq("id", id)
    .maybeSingle();
  const { data: people } = await supabase
    .from("activity_section_items")
    .select("photo_media_id, section:activity_sections!inner(activity_id)")
    .eq("section.activity_id", id)
    .not("photo_media_id", "is", null);
  const { data, error } = await supabase.from("activities").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: DELETE_DENIED };

  await syncMediaVisibility(supabase, [
    before?.cover_media_id,
    ...(people ?? []).map((row) => row.photo_media_id),
  ]);
  refreshTags("activities", ...(before ? [`activity:${before.slug}`] : []));
  redirect("/admin/atividades?eliminada=1");
}

/** "Subir" e "Descer" na lista de atividades (ordem do site). */
export async function moveActivity(fd: FormData): Promise<void> {
  await requireStaff("direcao");
  const id = readUuid(fd);
  const direction = parseDirection(fd.get("direction"));
  if (id && direction) {
    await moveRow(await createClient(), "activities", null, id, direction);
    refreshTags("activities");
  }
}
