"use server";

import { refreshTags } from "@/lib/admin/cache";
import { publicationPatch, SAVED_MESSAGE, type ContentFormState } from "@/lib/admin/content-form";
import { CHECK_FIELDS } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import { syncMediaVisibility } from "@/lib/admin/media/visibility";
import { SAVE_FAILED } from "@/lib/admin/messages";
import { isPageKey } from "@/lib/admin/pages/catalog";
import { parsePageForm, type PageValues } from "@/lib/admin/pages/schema";
import { createClient } from "@/lib/supabase/server";

export type PageFormState = ContentFormState<PageValues>;

/**
 * Grava uma das páginas fixas. A primeira gravação cria a linha; as seguintes
 * atualizam-na (upsert pela chave, que é única). Só a Direção.
 */
export async function savePage(_: PageFormState, fd: FormData): Promise<PageFormState> {
  const parsed = parsePageForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): PageFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });

  const guard = await actionGuard("direcao");
  if (!guard.ok) return fail(guard.message);
  const key = fd.get("key");
  if (!isPageKey(key)) return fail(SAVE_FAILED);
  if (!parsed.ok) return fail(CHECK_FIELDS, parsed.fieldErrors);

  const supabase = await createClient();
  const { data: current, error: readError } = await supabase
    .from("pages")
    .select("status, published_at, cover_media_id")
    .eq("key", key)
    .maybeSingle();
  if (readError) return fail(SAVE_FAILED);

  const { data } = parsed;
  const row = {
    key,
    title: data.title,
    summary: data.summary,
    body: data.body,
    cover_media_id: data.cover_media_id,
    seo_title: data.seo_title,
    seo_description: data.seo_description,
    ...publicationPatch(parsed.intent, current, parsed.scheduleIso, new Date()),
  };
  const { data: saved, error } = await supabase
    .from("pages")
    .upsert(row, { onConflict: "key" })
    .select("id")
    .maybeSingle();
  if (error || !saved) return fail(SAVE_FAILED);

  await syncMediaVisibility(supabase, [current?.cover_media_id, data.cover_media_id]);
  refreshTags("pages", `page:${key}`);
  return {
    status: "saved",
    message: SAVED_MESSAGE[parsed.intent],
    values: { ...values, schedule_date: "", schedule_time: "" },
  };
}
