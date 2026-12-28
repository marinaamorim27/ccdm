import "server-only";
import { ADMIN_PER_PAGE, displayStatusFilter, escapeLike } from "@/lib/admin/list";
import { captionOrAlt, toOptions, type MediaRow } from "@/lib/admin/media/queries";
import type { Db } from "@/lib/admin/media/types";
import type { GalleryValues } from "@/lib/admin/galleries/schema";
import { displayStatus, type ContentStatus, type DisplayStatus } from "@/lib/admin/status";
import { hasMinRole } from "@/lib/auth/roles";
import type { StaffSession } from "@/lib/auth/session";

const MEDIA_COLUMNS = "id, alt_text, caption, bucket, storage_path, variants";

export type GalleryListItem = {
  id: string;
  title: string;
  takenOn: string | null;
  display: DisplayStatus;
  photoCount: number;
  coverThumbUrl: string | null;
  coverAlt: string;
};

export async function listGalleriesAdmin(
  supabase: Db,
  { q, status, page }: { q: string; status: DisplayStatus | ""; page: number },
): Promise<{ items: GalleryListItem[]; totalPages: number }> {
  const now = new Date();
  let query = supabase
    .from("galleries")
    .select(
      `id, title, taken_on, status, published_at,
       items:gallery_items(count),
       cover:media!galleries_cover_media_id_fkey(${MEDIA_COLUMNS})`,
      { count: "exact" },
    )
    .order("taken_on", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range((page - 1) * ADMIN_PER_PAGE, page * ADMIN_PER_PAGE - 1);
  if (q) query = query.ilike("title", `%${escapeLike(q)}%`);
  if (status) query = query.or(displayStatusFilter(status, now));
  const { data, count, error } = await query;
  if (error) {
    if (error.code === "PGRST103") return { items: [], totalPages: 1 };
    throw new Error("Não foi possível ler as galerias.");
  }
  type Row = {
    id: string;
    title: string;
    taken_on: string | null;
    status: ContentStatus;
    published_at: string | null;
    items: { count: number }[];
    cover: MediaRow | null;
  };
  const rows = (data ?? []) as unknown as Row[];
  // Sem capa escolhida, mostra a primeira fotografia, como o site.
  const missing = rows.filter((row) => !row.cover).map((row) => row.id);
  if (missing.length) {
    const { data: firsts, error: itemsError } = await supabase
      .from("gallery_items")
      .select(`gallery_id, media:media!gallery_items_media_id_fkey(${MEDIA_COLUMNS})`)
      .in("gallery_id", missing)
      .order("position")
      .order("created_at")
      .order("media_id");
    if (itemsError) throw new Error("Não foi possível ler as galerias.");
    const first = new Map<string, MediaRow>();
    for (const item of (firsts ?? []) as unknown as { gallery_id: string; media: MediaRow }[])
      if (!first.has(item.gallery_id)) first.set(item.gallery_id, item.media);
    for (const row of rows) if (!row.cover) row.cover = first.get(row.id) ?? null;
  }
  const covers = await toOptions(
    supabase,
    rows.flatMap((row) => (row.cover ? [row.cover] : [])),
  );
  const coverById = new Map(covers.map((cover) => [cover.id, cover]));
  return {
    items: rows.map((row) => {
      const cover = row.cover ? coverById.get(row.cover.id) : undefined;
      return {
        id: row.id,
        title: row.title,
        takenOn: row.taken_on,
        display: displayStatus(row.status, row.published_at, now),
        photoCount: row.items[0]?.count ?? 0,
        coverThumbUrl: cover?.thumbUrl ?? null,
        coverAlt: cover?.alt ?? "",
      };
    }),
    totalPages: Math.max(1, Math.ceil((count ?? 0) / ADMIN_PER_PAGE)),
  };
}

export type GalleryItemAdmin = {
  mediaId: string;
  thumbUrl: string | null;
  alt: string;
  caption: string;
  position: number;
};

export type GalleryEditable = {
  id: string;
  slug: string;
  values: GalleryValues;
  status: ContentStatus;
  display: DisplayStatus;
  publishedAt: string | null;
  coverMediaId: string | null;
  canDelete: boolean;
  items: GalleryItemAdmin[];
};

/** Fotografias da galeria, pela ordem do site (posição e depois entrada). */
export async function galleryItemIds(supabase: Db, galleryId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("gallery_items")
    .select("media_id")
    .eq("gallery_id", galleryId)
    .order("position")
    .order("created_at")
    .order("media_id");
  if (error) throw new Error("Não foi possível ler as fotografias da galeria.");
  return (data ?? []).map((row) => row.media_id);
}

export async function getGalleryAdmin(
  supabase: Db,
  session: StaffSession,
  id: string,
): Promise<GalleryEditable | null> {
  const { data, error } = await supabase
    .from("galleries")
    .select(
      "id, slug, title, description, taken_on, activity_id, event_id, seo_title, seo_description, cover_media_id, status, published_at, created_by",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Não foi possível ler a galeria.");
  if (!data) return null;
  const items = await supabase
    .from("gallery_items")
    .select(`position, caption, media:media!gallery_items_media_id_fkey(${MEDIA_COLUMNS})`)
    .eq("gallery_id", id)
    .order("position")
    .order("created_at")
    .order("media_id");
  if (items.error) throw new Error("Não foi possível ler as fotografias da galeria.");
  type ItemRow = { position: number; caption: string | null; media: MediaRow };
  const rows = (items.data ?? []) as unknown as ItemRow[];
  const options = await toOptions(
    supabase,
    rows.map((row) => row.media),
  );
  return {
    id: data.id,
    slug: data.slug,
    values: {
      title: data.title,
      slug: data.slug,
      taken_on: data.taken_on ?? "",
      description: data.description ?? "",
      activity_id: data.activity_id ?? "",
      event_id: data.event_id ?? "",
      seo_title: data.seo_title ?? "",
      seo_description: data.seo_description ?? "",
      schedule_date: "",
      schedule_time: "",
    },
    status: data.status,
    display: displayStatus(data.status, data.published_at, new Date()),
    publishedAt: data.published_at,
    coverMediaId: data.cover_media_id,
    canDelete: hasMinRole(session.role, "direcao") || data.created_by === session.id,
    items: rows.map((row, index) => ({
      mediaId: row.media.id,
      thumbUrl: options[index]?.thumbUrl ?? null,
      alt: row.caption || captionOrAlt(row.media),
      caption: row.caption || (row.media.caption ?? ""),
      position: row.position,
    })),
  };
}
