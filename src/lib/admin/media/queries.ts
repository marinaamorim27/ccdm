import "server-only";
import { escapeLike } from "@/lib/admin/list";
import type { PhotoOption } from "@/lib/admin/media/options";
import type { Db } from "@/lib/admin/media/types";
import {
  findMediaUses,
  PRIVATE_BUCKET,
  PUBLIC_BUCKET,
  type MediaUse,
} from "@/lib/admin/media/visibility";
import { hasMinRole } from "@/lib/auth/roles";
import type { StaffSession } from "@/lib/auth/session";
import { publicMediaUrl } from "@/lib/media";

export const MEDIA_PER_PAGE = 20;
const SIGNED_SECONDS = 600;

export type MediaRow = {
  id: string;
  alt_text: string;
  caption: string | null;
  bucket: string;
  storage_path: string;
  variants: unknown;
};

function thumbPath(row: MediaRow): string | null {
  const thumb = (row.variants as { thumb?: unknown } | null)?.thumb;
  return typeof thumb === "string" ? thumb : null;
}

/** A legenda; fotografias antigas podem ter só o texto alternativo, que já não se edita. */
export const captionOrAlt = (row: { caption: string | null; alt_text: string }) =>
  row.caption?.trim() || row.alt_text;

/**
 * Miniaturas por URL assinado de curta duração (o bucket privado não é
 * público). Fotografias antigas sem miniatura usam a imagem completa.
 */
export async function toOptions(supabase: Db, rows: MediaRow[]): Promise<PhotoOption[]> {
  const privatePath = (row: MediaRow) =>
    thumbPath(row) ?? (row.bucket === PUBLIC_BUCKET ? null : row.storage_path);
  const paths = rows.map(privatePath).filter((path): path is string => Boolean(path));
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data } = await supabase.storage
      .from(PRIVATE_BUCKET)
      .createSignedUrls(paths, SIGNED_SECONDS);
    for (const item of data ?? [])
      if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  return rows.map((row) => {
    const path = privatePath(row);
    const thumbUrl = path ? (urls.get(path) ?? null) : publicMediaUrl(row.storage_path);
    return { id: row.id, alt: captionOrAlt(row), thumbUrl };
  });
}

export async function listMediaAdmin(
  supabase: Db,
  { q, page, perPage = MEDIA_PER_PAGE }: { q: string; page: number; perPage?: number },
): Promise<{ items: PhotoOption[]; totalPages: number }> {
  let query = supabase
    .from("media")
    .select("id, alt_text, caption, bucket, storage_path, variants", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * perPage, page * perPage - 1);
  if (q) {
    // Entre aspas, para vírgulas e parênteses não partirem o filtro.
    const pattern = `"${`%${escapeLike(q)}%`.replace(/[\\"]/g, "\\$&")}"`;
    query = query.or(`caption.ilike.${pattern},alt_text.ilike.${pattern}`);
  }
  const { data, count, error } = await query;
  if (error) {
    // Página para lá do fim: lista vazia.
    if (error.code === "PGRST103") return { items: [], totalPages: 1 };
    throw new Error("Não foi possível ler as fotografias.");
  }
  return {
    items: await toOptions(supabase, data ?? []),
    totalPages: Math.max(1, Math.ceil((count ?? 0) / perPage)),
  };
}

export type MediaDetail = {
  id: string;
  alt: string;
  caption: string;
  width: number | null;
  height: number | null;
  isPublic: boolean;
  url: string | null;
  uses: MediaUse[];
  canDelete: boolean;
};

export async function getMediaAdmin(
  supabase: Db,
  session: StaffSession,
  id: string,
): Promise<MediaDetail | null> {
  const { data: row } = await supabase
    .from("media")
    .select("id, alt_text, caption, width, height, bucket, storage_path, is_public, created_by")
    .eq("id", id)
    .maybeSingle();
  if (!row) return null;
  let url: string | null = null;
  if (row.bucket === PUBLIC_BUCKET) url = publicMediaUrl(row.storage_path);
  else {
    const { data } = await supabase.storage
      .from(PRIVATE_BUCKET)
      .createSignedUrl(row.storage_path, SIGNED_SECONDS);
    url = data?.signedUrl ?? null;
  }
  return {
    id: row.id,
    alt: captionOrAlt(row),
    caption: row.caption ?? "",
    width: row.width,
    height: row.height,
    isPublic: row.is_public,
    url,
    uses: await findMediaUses(supabase, row.id),
    // Só para mostrar o botão: a base de dados volta a decidir (RLS).
    canDelete: hasMinRole(session.role, "direcao") || row.created_by === session.id,
  };
}
