"use server";

import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { refreshTags } from "@/lib/admin/cache";
import {
  DELETE_DENIED,
  firstErrors,
  publicationPatch,
  readFields,
  SAVED_MESSAGE,
  titleField,
  type ContentFormState,
} from "@/lib/admin/content-form";
import { CHECK_FIELDS, readUuid, type EntityFormState } from "@/lib/admin/fields";
import { galleryItemIds } from "@/lib/admin/galleries/queries";
import { coverForPublish, galleryPublishError } from "@/lib/admin/galleries/rules";
import {
  galleryDescriptionField,
  parseGalleryForm,
  takenOnField,
  type GalleryValues,
} from "@/lib/admin/galleries/schema";
import { actionGuard } from "@/lib/admin/guard";
import { ingestUpload } from "@/lib/admin/media/ingest";
import { MediaError } from "@/lib/admin/media/process";
import type { Db } from "@/lib/admin/media/types";
import { PRIVATE_BUCKET, syncMediaVisibility } from "@/lib/admin/media/visibility";
import { SAVE_FAILED } from "@/lib/admin/messages";
import { slugFromTitle, slugInUse } from "@/lib/admin/slug-db";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

export type GalleryFormState = ContentFormState<GalleryValues>;

const NEW_FIELDS = ["title", "taken_on", "description"] as const;
export type NewGalleryValues = Record<(typeof NEW_FIELDS)[number], string>;
export type NewGalleryState = EntityFormState<NewGalleryValues>;

const SLUG_TAKEN = "Este endereço já está a ser usado. Escolha outro.";

const newGallerySchema = z.object({
  title: titleField,
  taken_on: takenOnField,
  description: galleryDescriptionField,
});

/** Cria uma galeria em rascunho e abre a sua página, pronta para receber fotografias. */
export async function createGallery(_: NewGalleryState, fd: FormData): Promise<NewGalleryState> {
  const values = readFields(fd, NEW_FIELDS);
  const fail = (message: string, fieldErrors: Record<string, string> = {}): NewGalleryState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });
  const guard = await actionGuard("editor");
  if (!guard.ok) return fail(guard.message);
  const parsed = newGallerySchema.safeParse(values);
  if (!parsed.success) return fail(CHECK_FIELDS, firstErrors(parsed.error));

  const supabase = await createClient();
  const slug = await slugFromTitle(supabase, "galleries", parsed.data.title, "galeria", null);
  const { data, error } = await supabase
    .from("galleries")
    .insert({ ...parsed.data, slug })
    .select("id")
    .single();
  if (error || !data) return fail(SAVE_FAILED);
  redirect(`/admin/galerias/${data.id}?criada=1`);
}

/** Grava os dados da galeria; o botão carregado decide o estado. */
export async function saveGallery(_: GalleryFormState, fd: FormData): Promise<GalleryFormState> {
  const parsed = parseGalleryForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): GalleryFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });
  const guard = await actionGuard("editor");
  if (!guard.ok) return fail(guard.message);
  if (!parsed.ok) return fail(CHECK_FIELDS, parsed.fieldErrors);
  const id = readUuid(fd);
  if (!id) return fail(SAVE_FAILED);

  const supabase = await createClient();
  const { data: current, error: readError } = await supabase
    .from("galleries")
    .select("status, published_at, slug, cover_media_id")
    .eq("id", id)
    .maybeSingle();
  if (readError) return fail(SAVE_FAILED);
  if (!current) return fail("Esta galeria já não existe.");

  const mediaIds = await galleryItemIds(supabase, id);
  const publishError = galleryPublishError(parsed.intent, mediaIds.length);
  if (publishError) return fail(publishError);

  const { data } = parsed;
  let slug = current.slug;
  if (data.slug && data.slug !== current.slug) {
    if (await slugInUse(supabase, "galleries", data.slug, id))
      return fail(SLUG_TAKEN, { slug: SLUG_TAKEN });
    slug = data.slug;
  }
  const publishing = parsed.intent === "publish" || parsed.intent === "schedule";
  const cover = publishing
    ? coverForPublish(current.cover_media_id, mediaIds)
    : current.cover_media_id;

  const { error } = await supabase
    .from("galleries")
    .update({
      title: data.title,
      taken_on: data.taken_on,
      description: data.description,
      activity_id: data.activity_id,
      event_id: data.event_id,
      seo_title: data.seo_title,
      seo_description: data.seo_description,
      slug,
      cover_media_id: cover,
      ...publicationPatch(parsed.intent, current, parsed.scheduleIso, new Date()),
    })
    .eq("id", id);
  if (error?.code === "23505") return fail(SLUG_TAKEN, { slug: SLUG_TAKEN });
  if (error) return fail(SAVE_FAILED);

  await syncMediaVisibility(supabase, [...mediaIds, current.cover_media_id, cover]);
  refreshTags("galleries", `gallery:${slug}`, `gallery:${current.slug}`);
  return {
    status: "saved",
    message: SAVED_MESSAGE[parsed.intent],
    values: { ...values, slug, schedule_date: "", schedule_time: "" },
  };
}

/** Elimina a galeria; as fotografias ficam na biblioteca (o RLS só deixa o autor ou a direção). */
export async function deleteGallery(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readUuid(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("galleries")
    .select("slug, cover_media_id")
    .eq("id", id)
    .maybeSingle();
  const mediaIds = before ? await galleryItemIds(supabase, id) : [];
  const { data, error } = await supabase.from("galleries").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: DELETE_DENIED };

  await syncMediaVisibility(supabase, [...mediaIds, before?.cover_media_id]);
  refreshTags("galleries", ...(before ? [`gallery:${before.slug}`] : []));
  redirect("/admin/galerias?eliminada=1");
}

const uploadInput = z.object({
  galleryId: z.uuid(),
  uploadPath: z.string().min(1).max(200),
  alt: z.string().trim().min(1, { error: "Escreva o texto alternativo." }).max(300, {
    error: "O texto alternativo tem no máximo 300 caracteres.",
  }),
});

/** Posição seguinte à maior que já existe na galeria (10 para a primeira fotografia). */
async function nextPosition(supabase: Db, galleryId: string): Promise<number> {
  const { data } = await supabase
    .from("gallery_items")
    .select("position")
    .eq("gallery_id", galleryId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data?.position ?? 0) + 10;
}

/** Depois de cada fotografia ficar no bucket: processa-a e junta-a ao fim da galeria. */
export async function addUploadToGallery(
  galleryId: string,
  uploadPath: string,
  alt: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return { ok: false, error: guard.message };
  const input = uploadInput.safeParse({ galleryId, uploadPath, alt });
  if (!input.success) return { ok: false, error: input.error.issues[0]?.message ?? SAVE_FAILED };

  const supabase = await createClient();
  const { data: gallery } = await supabase
    .from("galleries")
    .select("slug, status")
    .eq("id", input.data.galleryId)
    .maybeSingle();
  if (!gallery) return { ok: false, error: "Esta galeria já não existe." };

  let mediaId: string;
  try {
    ({ id: mediaId } = await ingestUpload(supabase, {
      uploadPath: input.data.uploadPath,
      alt: input.data.alt,
    }));
  } catch (error) {
    if (error instanceof MediaError) return { ok: false, error: error.message };
    console.error("Galerias: falha no envio.", error);
    return { ok: false, error: SAVE_FAILED };
  }

  const { error } = await supabase.from("gallery_items").insert({
    gallery_id: input.data.galleryId,
    media_id: mediaId,
    position: await nextPosition(supabase, input.data.galleryId),
  });
  if (error) {
    // Não deixa na biblioteca uma fotografia que ninguém pediu.
    const { data: removed } = await supabase
      .from("media")
      .delete()
      .eq("id", mediaId)
      .select("storage_path, variants");
    const row = removed?.[0];
    if (row) {
      const thumb = (row.variants as { thumb?: unknown } | null)?.thumb;
      await supabase.storage
        .from(PRIVATE_BUCKET)
        .remove([row.storage_path, ...(typeof thumb === "string" ? [thumb] : [])]);
    }
    return { ok: false, error: SAVE_FAILED };
  }

  if (gallery.status === "published") {
    await syncMediaVisibility(supabase, [mediaId]);
    refreshTags("galleries", `gallery:${gallery.slug}`);
  }
  return { ok: true };
}
