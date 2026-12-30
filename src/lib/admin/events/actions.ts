"use server";

import { redirect } from "next/navigation";
import { z } from "@/lib/zod";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { refreshTags } from "@/lib/admin/cache";
import {
  DELETE_DENIED,
  publicationPatch,
  savedPath,
  type ContentFormState,
} from "@/lib/admin/content-form";
import { actionGuard } from "@/lib/admin/guard";
import { syncMediaVisibility } from "@/lib/admin/media/visibility";
import { SAVE_FAILED } from "@/lib/admin/messages";
import { isPastEvent } from "@/lib/admin/events/queries";
import { parseEventForm, type EventValues } from "@/lib/admin/events/schema";
import { slugFromTitle, slugInUse } from "@/lib/admin/slug-db";
import { createClient } from "@/lib/supabase/server";

export type EventFormState = ContentFormState<EventValues>;

const idSchema = z.uuid();
const SLUG_TAKEN = "Este endereço já está a ser usado. Escolha outro.";

function readId(fd: FormData): string | null | false {
  const value = fd.get("id");
  if (value === null || value === "") return null;
  const parsed = idSchema.safeParse(value);
  return parsed.success ? parsed.data : false;
}

/** Cria ou atualiza um evento; o botão carregado decide o estado. */
export async function saveEvent(_: EventFormState, fd: FormData): Promise<EventFormState> {
  const parsed = parseEventForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): EventFormState => ({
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
      .from("events")
      .select("status, published_at, slug, cover_media_id")
      .eq("id", id)
      .maybeSingle();
    if (error) return fail(SAVE_FAILED);
    if (!data) return fail("Este evento já não existe.");
    current = data;
  }

  const { data } = parsed;
  let slug: string;
  if (data.slug && data.slug !== current?.slug) {
    if (await slugInUse(supabase, "events", data.slug, id))
      return fail(SLUG_TAKEN, { slug: SLUG_TAKEN });
    slug = data.slug;
  } else {
    slug = current?.slug ?? (await slugFromTitle(supabase, "events", data.title, "evento", null));
  }

  const row = {
    title: data.title,
    excerpt: data.excerpt,
    body: data.body,
    cover_media_id: data.cover_media_id,
    activity_id: data.activity_id,
    location_id: data.location_id,
    location_note: data.location_note,
    starts_at: data.starts_at,
    ends_at: data.ends_at,
    all_day: data.all_day,
    is_featured: data.is_featured,
    slug,
    ...publicationPatch(parsed.intent, current, parsed.scheduleIso, new Date()),
  };

  const result = id
    ? await supabase.from("events").update(row).eq("id", id).select("id").maybeSingle()
    : await supabase.from("events").insert(row).select("id").single();
  if (result.error?.code === "23505") return fail(SLUG_TAKEN, { slug: SLUG_TAKEN });
  if (result.error || !result.data) return fail(SAVE_FAILED);

  await syncMediaVisibility(supabase, [current?.cover_media_id, data.cover_media_id]);
  refreshTags("events", `event:${slug}`, ...(current ? [`event:${current.slug}`] : []));

  // A lista abre nos próximos eventos: um evento passado só aparece no outro filtro.
  const query: Record<string, string> = isPastEvent(data, new Date()) ? { quando: "passados" } : {};
  redirect(savedPath("/admin/eventos", parsed.intent, query));
}

/** Elimina um evento (o RLS só deixa o autor ou a direção). */
export async function deleteEvent(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readId(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("events")
    .select("slug, cover_media_id")
    .eq("id", id)
    .maybeSingle();
  const { data, error } = await supabase.from("events").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: DELETE_DENIED };

  await syncMediaVisibility(supabase, [before?.cover_media_id]);
  refreshTags("events", ...(before ? [`event:${before.slug}`] : []));
  redirect("/admin/eventos?eliminada=1");
}
