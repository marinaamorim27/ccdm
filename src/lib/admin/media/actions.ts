"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "@/lib/zod";
import { MEDIA_DEPENDENT_TAGS, refreshTags } from "@/lib/admin/cache";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { savedPath } from "@/lib/admin/content-form";
import { actionGuard } from "@/lib/admin/guard";
import { ingestUpload } from "@/lib/admin/media/ingest";
import type { PhotoOption } from "@/lib/admin/media/options";
import { listMediaAdmin, toOptions } from "@/lib/admin/media/queries";
import { MediaError } from "@/lib/admin/media/process";
import { findMediaUses, PRIVATE_BUCKET, PUBLIC_BUCKET } from "@/lib/admin/media/visibility";
import { DELETE_DENIED, SAVE_FAILED } from "@/lib/admin/messages";
import { createClient } from "@/lib/supabase/server";

type MediaField = "alt" | "caption" | "credit" | "file";
export type MediaFormState =
  | { status: "idle" }
  | { status: "ok"; id: string; photo?: PhotoOption }
  | { status: "error"; message: string; fieldErrors: Partial<Record<MediaField, string>> };

const textsSchema = z.object({
  alt: z
    .string()
    .trim()
    .min(1, { error: "Escreva o texto alternativo." })
    .max(300, { error: "O texto alternativo tem no máximo 300 caracteres." }),
  caption: z.string().trim().max(500, { error: "A legenda tem no máximo 500 caracteres." }),
  credit: z.string().trim().max(150, { error: "O crédito tem no máximo 150 caracteres." }),
});

function readTexts(fd: FormData) {
  const get = (name: string) => {
    const value = fd.get(name);
    return typeof value === "string" ? value : "";
  };
  return textsSchema.safeParse({ alt: get("alt"), caption: get("caption"), credit: get("credit") });
}

function fieldErrors(error: z.ZodError) {
  const out: Partial<Record<MediaField, string>> = {};
  for (const issue of error.issues) out[issue.path[0] as MediaField] ??= issue.message;
  return out;
}

/** Pede um endereço de envio assinado para o bucket privado (só equipa). */
export async function requestUpload(): Promise<
  { ok: true; path: string; token: string } | { ok: false; error: string }
> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return { ok: false, error: guard.message };
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(PRIVATE_BUCKET)
    .createSignedUploadUrl(`envios/${randomUUID()}`);
  if (error || !data)
    return { ok: false, error: "Não foi possível preparar o envio. Tente de novo." };
  return { ok: true, path: data.path, token: data.token };
}

/** Depois do envio: valida, limpa os metadados e acrescenta à biblioteca. */
export async function finishUpload(_: MediaFormState, fd: FormData): Promise<MediaFormState> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return { status: "error", message: guard.message, fieldErrors: {} };
  const texts = readTexts(fd);
  if (!texts.success) {
    return {
      status: "error",
      message: "Reveja os campos assinalados.",
      fieldErrors: fieldErrors(texts.error),
    };
  }
  const path = fd.get("path");
  if (typeof path !== "string") {
    return {
      status: "error",
      message: "Escolha uma fotografia.",
      fieldErrors: { file: "Escolha uma fotografia." },
    };
  }
  try {
    const supabase = await createClient();
    const { id } = await ingestUpload(supabase, { uploadPath: path, ...texts.data });
    const { data: row } = await supabase
      .from("media")
      .select("id, alt_text, bucket, storage_path, variants")
      .eq("id", id)
      .single();
    const [photo] = row ? await toOptions(supabase, [row]) : [];
    return { status: "ok", id, photo };
  } catch (error) {
    const message = error instanceof MediaError ? error.message : SAVE_FAILED;
    if (!(error instanceof MediaError)) console.error("Fotografias: falha no envio.", error);
    return { status: "error", message, fieldErrors: { file: message } };
  }
}

/** Atualiza o texto alternativo, a legenda e o crédito. */
export async function updateMedia(_: MediaFormState, fd: FormData): Promise<MediaFormState> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return { status: "error", message: guard.message, fieldErrors: {} };
  const id = z.uuid().safeParse(fd.get("id"));
  const texts = readTexts(fd);
  if (!id.success) return { status: "error", message: SAVE_FAILED, fieldErrors: {} };
  if (!texts.success) {
    return {
      status: "error",
      message: "Reveja os campos assinalados.",
      fieldErrors: fieldErrors(texts.error),
    };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("media")
    .update({
      alt_text: texts.data.alt,
      caption: texts.data.caption || null,
      credit: texts.data.credit || null,
    })
    .eq("id", id.data)
    .select("id");
  if (error || !data?.length) return { status: "error", message: SAVE_FAILED, fieldErrors: {} };
  refreshTags(...MEDIA_DEPENDENT_TAGS);
  redirect(savedPath("/admin/fotografias", "save"));
}

/** Elimina uma fotografia que não esteja a ser usada em lado nenhum. */
export async function deleteMedia(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = z.uuid().safeParse(fd.get("id"));
  if (!id.success) return { status: "error", message: "Fotografia inválida." };

  const supabase = await createClient();
  const uses = await findMediaUses(supabase, id.data);
  if (uses.length > 0) {
    return {
      status: "error",
      message: `Esta fotografia está a ser usada em: ${uses.map((use) => use.label).join("; ")}.`,
    };
  }
  const { data, error } = await supabase
    .from("media")
    .delete()
    .eq("id", id.data)
    .select("bucket, storage_path, variants");
  if (error) return { status: "error", message: "Não foi possível eliminar. Tente de novo." };
  if (!data?.length) return { status: "error", message: DELETE_DENIED };
  const [row] = data;
  const thumb = (row.variants as { thumb?: unknown } | null)?.thumb;
  await supabase.storage
    .from(PRIVATE_BUCKET)
    .remove([row.storage_path, ...(typeof thumb === "string" ? [thumb] : [])]);
  if (row.bucket === PUBLIC_BUCKET)
    await supabase.storage.from(PUBLIC_BUCKET).remove([row.storage_path]);
  redirect("/admin/fotografias?eliminada=1");
}

/** Fotografias para escolher como capa (pesquisa pelo texto alternativo). */
export async function searchPhotos(q: string): Promise<PhotoOption[]> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return [];
  const term = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const { items } = await listMediaAdmin(await createClient(), { q: term, page: 1, perPage: 30 });
  return items;
}
