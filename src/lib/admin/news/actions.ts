"use server";

import { redirect } from "next/navigation";
import { z } from "@/lib/zod";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { refreshTags } from "@/lib/admin/cache";
import {
  DELETE_DENIED,
  publicationPatch,
  SAVED_MESSAGE,
  type ContentFormState,
} from "@/lib/admin/content-form";
import { actionGuard } from "@/lib/admin/guard";
import { syncMediaVisibility } from "@/lib/admin/media/visibility";
import { SAVE_FAILED } from "@/lib/admin/messages";
import { parseNewsForm, type NewsValues } from "@/lib/admin/news/schema";
import { slugFromTitle, slugInUse } from "@/lib/admin/slug-db";
import { createClient } from "@/lib/supabase/server";

export type NewsFormState = ContentFormState<NewsValues>;

const idSchema = z.uuid();
const SLUG_TAKEN = "Este endereço já está a ser usado. Escolha outro.";

function readId(fd: FormData): string | null | false {
  const value = fd.get("id");
  if (value === null || value === "") return null;
  const parsed = idSchema.safeParse(value);
  return parsed.success ? parsed.data : false;
}

/** Cria ou atualiza uma notícia; o botão carregado decide o estado. */
export async function saveNews(_: NewsFormState, fd: FormData): Promise<NewsFormState> {
  const parsed = parseNewsForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): NewsFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });

  const guard = await actionGuard("editor");
  if (!guard.ok) return fail(guard.message);
  if (!parsed.ok) return fail("Reveja os campos assinalados.", parsed.fieldErrors);
  const id = readId(fd);
  if (id === false) return fail(SAVE_FAILED);

  const supabase = await createClient();
  let current: {
    status: "draft" | "published" | "archived";
    published_at: string | null;
    slug: string;
    cover_media_id: string | null;
  } | null = null;
  if (id) {
    const { data, error } = await supabase
      .from("news")
      .select("status, published_at, slug, cover_media_id")
      .eq("id", id)
      .maybeSingle();
    if (error) return fail(SAVE_FAILED);
    if (!data) return fail("Esta notícia já não existe.");
    current = data;
  }

  const { data } = parsed;
  let slug: string;
  if (data.slug && data.slug !== current?.slug) {
    if (await slugInUse(supabase, "news", data.slug, id))
      return fail(SLUG_TAKEN, { slug: SLUG_TAKEN });
    slug = data.slug;
  } else {
    slug = current?.slug ?? (await slugFromTitle(supabase, "news", data.title, "noticia", null));
  }

  const row = {
    title: data.title,
    excerpt: data.excerpt,
    body: data.body,
    cover_media_id: data.cover_media_id,
    activity_id: data.activity_id,
    slug,
    ...publicationPatch(parsed.intent, current, parsed.scheduleIso, new Date()),
  };

  const result = id
    ? await supabase.from("news").update(row).eq("id", id).select("id").maybeSingle()
    : await supabase.from("news").insert(row).select("id").single();
  if (result.error?.code === "23505") return fail(SLUG_TAKEN, { slug: SLUG_TAKEN });
  if (result.error || !result.data) return fail(SAVE_FAILED);

  await syncMediaVisibility(supabase, [current?.cover_media_id, data.cover_media_id]);
  refreshTags("news", `news:${slug}`, ...(current ? [`news:${current.slug}`] : []));

  if (!id) redirect(`/admin/noticias/${result.data.id}?guardado=${parsed.intent}`);
  return {
    status: "saved",
    message: SAVED_MESSAGE[parsed.intent],
    values: { ...values, slug, schedule_date: "", schedule_time: "" },
  };
}

/** Elimina uma notícia (o RLS só deixa o autor ou a direção). */
export async function deleteNews(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readId(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("news")
    .select("slug, cover_media_id")
    .eq("id", id)
    .maybeSingle();
  const { data, error } = await supabase.from("news").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: DELETE_DENIED };

  await syncMediaVisibility(supabase, [before?.cover_media_id]);
  refreshTags("news", ...(before ? [`news:${before.slug}`] : []));
  redirect("/admin/noticias?eliminada=1");
}
