"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { MEDIA_DEPENDENT_TAGS, refreshTags } from "@/lib/admin/cache";
import {
  DELETE_DENIED,
  firstErrors,
  publicationPatch,
  readFields,
  SAVED_MESSAGE,
  titleField,
  type ContentFormState,
} from "@/lib/admin/content-form";
import {
  CHECK_FIELDS,
  optionalText,
  readUuid,
  requiredText,
  type EntityFormState,
} from "@/lib/admin/fields";
import { galleryItemIds } from "@/lib/admin/galleries/queries";
import {
  ALREADY_IN_GALLERY,
  coverForPublish,
  galleryPublishError,
  LAST_PHOTO_PUBLISHED,
} from "@/lib/admin/galleries/rules";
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
import { parseDirection, reorder } from "@/lib/admin/order";
import { writeGalleryOrder } from "@/lib/admin/order-db";
import { slugFromTitle, slugInUse } from "@/lib/admin/slug-db";
import { requireStaff } from "@/lib/auth/session";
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

const NO_ALT = "Esta fotografia não tem texto alternativo. Escreva-o primeiro em Fotografias.";

/** Lê a galeria (slug e estado) para decidir o que atualizar no site. */
async function readGallery(supabase: Db, id: string) {
  const { data } = await supabase
    .from("galleries")
    .select("slug, status, cover_media_id")
    .eq("id", id)
    .maybeSingle();
  return data;
}

/** Depois de mudar as fotografias de uma galeria: visibilidade, site e esta página. */
async function afterItemsChange(
  supabase: Db,
  gallery: { slug: string; status: string },
  mediaIds: (string | null | undefined)[],
) {
  if (mediaIds.length) await syncMediaVisibility(supabase, mediaIds);
  if (gallery.status === "published") refreshTags("galleries", `gallery:${gallery.slug}`);
  // Uma galeria em rascunho não muda nenhuma etiqueta: a página do painel
  // tem de ser pedida de novo à mesma.
  refresh();
}

/** "Subir" e "Descer" de uma fotografia na galeria. */
export async function moveGalleryItem(fd: FormData): Promise<void> {
  // Sem estado para mostrar mensagens: sem sessão, vai para a entrada.
  await requireStaff("editor");
  const galleryId = readUuid(fd, "gallery_id");
  const mediaId = readUuid(fd);
  const direction = parseDirection(fd.get("direction"));
  if (!galleryId || !mediaId || !direction) return;
  const supabase = await createClient();
  const gallery = await readGallery(supabase, galleryId);
  if (!gallery) return;
  const next = reorder(await galleryItemIds(supabase, galleryId), mediaId, direction);
  if (next && (await writeGalleryOrder(supabase, galleryId, next)) === "ok")
    await afterItemsChange(supabase, gallery, []);
}

/** "Usar como capa": só uma fotografia que esteja na galeria. */
export async function setGalleryCover(fd: FormData): Promise<void> {
  await requireStaff("editor");
  const galleryId = readUuid(fd, "gallery_id");
  const mediaId = readUuid(fd, "media_id");
  if (!galleryId || !mediaId) return;
  const supabase = await createClient();
  const gallery = await readGallery(supabase, galleryId);
  if (!gallery || !(await galleryItemIds(supabase, galleryId)).includes(mediaId)) return;
  const { error } = await supabase
    .from("galleries")
    .update({ cover_media_id: mediaId })
    .eq("id", galleryId);
  if (!error) await afterItemsChange(supabase, gallery, [mediaId, gallery.cover_media_id]);
}

const ITEM_FIELDS = ["caption", "alt"] as const;
export type GalleryItemValues = Record<(typeof ITEM_FIELDS)[number], string>;
export type GalleryItemState = EntityFormState<GalleryItemValues>;

const itemSchema = z.object({
  caption: optionalText(500, "A legenda tem no máximo 500 caracteres."),
  alt: requiredText(
    300,
    "Escreva o texto alternativo.",
    "O texto alternativo tem no máximo 300 caracteres.",
  ),
});

/** Legenda nesta galeria e texto alternativo da fotografia (em todo o site). */
export async function saveGalleryItem(
  _: GalleryItemState,
  fd: FormData,
): Promise<GalleryItemState> {
  const values = readFields(fd, ITEM_FIELDS);
  const fail = (message: string, fieldErrors: Record<string, string> = {}): GalleryItemState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });
  const guard = await actionGuard("editor");
  if (!guard.ok) return fail(guard.message);
  const parsed = itemSchema.safeParse(values);
  if (!parsed.success) return fail(CHECK_FIELDS, firstErrors(parsed.error));
  const galleryId = readUuid(fd, "gallery_id");
  const mediaId = readUuid(fd, "media_id");
  if (!galleryId || !mediaId) return fail(SAVE_FAILED);

  const supabase = await createClient();
  const gallery = await readGallery(supabase, galleryId);
  if (!gallery) return fail("Esta galeria já não existe.");
  const item = await supabase
    .from("gallery_items")
    .update({ caption: parsed.data.caption })
    .eq("gallery_id", galleryId)
    .eq("media_id", mediaId)
    .select("media_id");
  if (item.error) return fail(SAVE_FAILED);
  if (!item.data?.length) return fail("Esta fotografia já não está na galeria.");
  const media = await supabase
    .from("media")
    .update({ alt_text: parsed.data.alt })
    .eq("id", mediaId)
    .select("id");
  if (media.error || !media.data?.length) return fail(SAVE_FAILED);

  // O texto alternativo aparece em todo o site, não só nesta galeria.
  refreshTags(...MEDIA_DEPENDENT_TAGS, `gallery:${gallery.slug}`);
  return {
    status: "saved",
    message: "Guardado.",
    values: { caption: parsed.data.caption ?? "", alt: parsed.data.alt },
  };
}

/** "Retirar da galeria": a fotografia continua na biblioteca. */
export async function removeGalleryItem(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return { status: "error", message: guard.message };
  const galleryId = readUuid(fd, "gallery_id");
  const mediaId = readUuid(fd);
  if (!galleryId || !mediaId) return { status: "error", message: SAVE_FAILED };

  const supabase = await createClient();
  const gallery = await readGallery(supabase, galleryId);
  if (!gallery) return { status: "error", message: "Esta galeria já não existe." };
  const ids = await galleryItemIds(supabase, galleryId);
  if (!ids.includes(mediaId)) {
    refresh();
    return { status: "idle" };
  }
  if (gallery.status === "published" && ids.length <= 1)
    return { status: "error", message: LAST_PHOTO_PUBLISHED };

  if (gallery.cover_media_id === mediaId) {
    const { error } = await supabase
      .from("galleries")
      .update({ cover_media_id: null })
      .eq("id", galleryId);
    if (error) return { status: "error", message: SAVE_FAILED };
  }
  const { data, error } = await supabase
    .from("gallery_items")
    .delete()
    .eq("gallery_id", galleryId)
    .eq("media_id", mediaId)
    .select("media_id");
  if (error || !data?.length) return { status: "error", message: SAVE_FAILED };

  await afterItemsChange(supabase, gallery, [mediaId]);
  return { status: "idle" };
}

export type AddLibraryState =
  { status: "idle" } | { status: "ok" } | { status: "error"; message: string };

/** "Juntar da biblioteca": acrescenta uma fotografia existente ao fim da galeria. */
export async function addLibraryPhoto(_: AddLibraryState, fd: FormData): Promise<AddLibraryState> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return { status: "error", message: guard.message };
  const galleryId = readUuid(fd, "gallery_id");
  const mediaId = readUuid(fd, "media_id");
  if (!galleryId || !mediaId) return { status: "error", message: SAVE_FAILED };

  const supabase = await createClient();
  const [gallery, media] = await Promise.all([
    readGallery(supabase, galleryId),
    supabase.from("media").select("alt_text").eq("id", mediaId).maybeSingle(),
  ]);
  if (!gallery) return { status: "error", message: "Esta galeria já não existe." };
  if (!media.data) return { status: "error", message: "Esta fotografia já não existe." };
  if (!media.data.alt_text.trim()) return { status: "error", message: NO_ALT };

  const { error } = await supabase.from("gallery_items").insert({
    gallery_id: galleryId,
    media_id: mediaId,
    position: await nextPosition(supabase, galleryId),
  });
  if (error?.code === "23505") return { status: "error", message: ALREADY_IN_GALLERY };
  if (error) return { status: "error", message: SAVE_FAILED };

  await afterItemsChange(supabase, gallery, [mediaId]);
  return { status: "ok" };
}
