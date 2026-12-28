import "server-only";
import type { ContentRow } from "@/components/admin/content-list";
import { ADMIN_PER_PAGE, displayStatusFilter, escapeLike } from "@/lib/admin/list";
import type { PhotoOption } from "@/lib/admin/media/options";
import { toOptions } from "@/lib/admin/media/queries";
import type { Db } from "@/lib/admin/media/types";
import { displayStatus, type ContentStatus, type DisplayStatus } from "@/lib/admin/status";
import { hasMinRole } from "@/lib/auth/roles";
import type { StaffSession } from "@/lib/auth/session";
import { formatNewsDate } from "@/lib/format/dates";
import { parseRichText, type RichTextDoc } from "@/lib/richtext/schema";

export async function listNewsAdmin(
  supabase: Db,
  { q, status, page }: { q: string; status: DisplayStatus | ""; page: number },
): Promise<{ items: ContentRow[]; totalPages: number }> {
  const now = new Date();
  let query = supabase
    .from("news")
    .select(
      "id, title, status, published_at, author:profiles!news_created_by_fkey(full_name), activity:activities!news_activity_id_fkey(name)",
      {
        count: "exact",
      },
    )
    .order("updated_at", { ascending: false })
    .range((page - 1) * ADMIN_PER_PAGE, page * ADMIN_PER_PAGE - 1);
  if (q) query = query.ilike("title", `%${escapeLike(q)}%`);
  if (status) query = query.or(displayStatusFilter(status, now));
  const { data, count, error } = await query;
  if (error) {
    if (error.code === "PGRST103") return { items: [], totalPages: 1 };
    throw new Error("Não foi possível ler as notícias.");
  }
  return {
    items: (data ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      status: displayStatus(row.status, row.published_at, now),
      date: row.published_at ? formatNewsDate(row.published_at) : null,
      author: row.author?.full_name || null,
      activity: row.activity?.name ?? null,
    })),
    totalPages: Math.max(1, Math.ceil((count ?? 0) / ADMIN_PER_PAGE)),
  };
}

export type NewsEditable = {
  id: string;
  title: string;
  excerpt: string;
  body: RichTextDoc;
  slug: string;
  activityId: string;
  cover: PhotoOption | null;
  status: ContentStatus;
  publishedAt: string | null;
  display: DisplayStatus;
  canDelete: boolean;
};

export async function getNewsAdmin(
  supabase: Db,
  session: StaffSession,
  id: string,
): Promise<NewsEditable | null> {
  const { data, error } = await supabase
    .from("news")
    .select(
      "id, title, excerpt, body, slug, activity_id, status, published_at, created_by, cover:media!news_cover_media_id_fkey(id, alt_text, caption, bucket, storage_path, variants)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Não foi possível ler a notícia.");
  if (!data) return null;
  const body = parseRichText(data.body);
  const [cover] = data.cover ? await toOptions(supabase, [data.cover]) : [];
  return {
    id: data.id,
    title: data.title,
    excerpt: data.excerpt ?? "",
    body: body.ok ? body.doc : { type: "doc", content: [] },
    slug: data.slug,
    activityId: data.activity_id ?? "",
    cover: cover ?? null,
    status: data.status,
    publishedAt: data.published_at,
    display: displayStatus(data.status, data.published_at, new Date()),
    canDelete: hasMinRole(session.role, "direcao") || data.created_by === session.id,
  };
}

/** Atividades para o campo "Atividade" (todas, publicadas ou não). */
export async function activityOptions(supabase: Db): Promise<{ value: string; label: string }[]> {
  const { data, error } = await supabase.from("activities").select("id, name").order("name");
  if (error) throw new Error("Não foi possível ler as atividades.");
  return (data ?? []).map((row) => ({ value: row.id, label: row.name }));
}
