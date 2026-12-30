import "server-only";
import type { ContentRow } from "@/components/admin/content-list";
import { ADMIN_PER_PAGE, displayStatusFilter, escapeLike } from "@/lib/admin/list";
import type { PhotoOption } from "@/lib/admin/media/options";
import { toOptions } from "@/lib/admin/media/queries";
import type { Db } from "@/lib/admin/media/types";
import { displayStatus, type ContentStatus, type DisplayStatus } from "@/lib/admin/status";
import { hasMinRole } from "@/lib/auth/roles";
import type { StaffSession } from "@/lib/auth/session";
import {
  formatEventDate,
  formatNewsDate,
  isoToLisbonInput,
  lisbonDayStart,
} from "@/lib/format/dates";
import { parseRichText, type RichTextDoc } from "@/lib/richtext/schema";

export type EventWhen = "proximos" | "passados";

/** Data do evento na lista do painel, por exemplo "15 jul 2026, 21:30". */
export function eventListDate(iso: string, allDay: boolean): string {
  const date = formatEventDate(iso);
  const day = `${date.day} ${date.monthShort} ${date.year}`;
  return allDay || !date.time ? day : `${day}, ${date.time}`;
}

/** O evento está no filtro «passados» da lista do painel (a mesma regra da pesquisa abaixo). */
export function isPastEvent(
  { starts_at, ends_at }: { starts_at: string; ends_at: string | null },
  now: Date,
): boolean {
  return new Date(starts_at) < lisbonDayStart(now) && (!ends_at || new Date(ends_at) < now);
}

export async function listEventsAdmin(
  supabase: Db,
  {
    q,
    status,
    when,
    page,
  }: { q: string; status: DisplayStatus | ""; when: EventWhen; page: number },
): Promise<{ items: ContentRow[]; totalPages: number }> {
  const now = new Date();
  const dayStart = `"${lisbonDayStart(now).toISOString()}"`;
  const nowAt = `"${now.toISOString()}"`;
  let query = supabase
    .from("events")
    .select(
      "id, title, status, published_at, starts_at, all_day, is_featured, author:profiles!events_created_by_fkey(full_name), activity:activities!events_activity_id_fkey(name)",
      { count: "exact" },
    )
    .order("starts_at", { ascending: when === "proximos" })
    .range((page - 1) * ADMIN_PER_PAGE, page * ADMIN_PER_PAGE - 1);
  // Como na agenda pública: um evento de hoje ou ainda a decorrer é próximo.
  query =
    when === "proximos"
      ? query.or(`starts_at.gte.${dayStart},ends_at.gte.${nowAt}`)
      : query
          .lt("starts_at", lisbonDayStart(now).toISOString())
          .or(`ends_at.is.null,ends_at.lt.${nowAt}`);
  if (q) query = query.ilike("title", `%${escapeLike(q)}%`);
  if (status) query = query.or(displayStatusFilter(status, now));
  const { data, count, error } = await query;
  if (error) {
    if (error.code === "PGRST103") return { items: [], totalPages: 1 };
    throw new Error("Não foi possível ler os eventos.");
  }
  return {
    items: (data ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      status: displayStatus(row.status, row.published_at, now),
      date: eventListDate(row.starts_at, row.all_day),
      author: row.author?.full_name || null,
      activity: row.activity?.name ?? null,
      ...(row.is_featured ? { note: "Em destaque" } : {}),
    })),
    totalPages: Math.max(1, Math.ceil((count ?? 0) / ADMIN_PER_PAGE)),
  };
}

export type EventEditable = {
  id: string;
  title: string;
  excerpt: string;
  body: RichTextDoc;
  slug: string;
  activityId: string;
  locationId: string;
  locationNote: string;
  allDay: boolean;
  isFeatured: boolean;
  start: { date: string; time: string };
  end: { date: string; time: string } | null;
  cover: PhotoOption | null;
  status: ContentStatus;
  publishedAt: string | null;
  display: DisplayStatus;
  canDelete: boolean;
};

export async function getEventAdmin(
  supabase: Db,
  session: StaffSession,
  id: string,
): Promise<EventEditable | null> {
  const { data, error } = await supabase
    .from("events")
    .select(
      "id, title, excerpt, body, slug, activity_id, location_id, location_note, all_day, is_featured, starts_at, ends_at, status, published_at, created_by, cover:media!events_cover_media_id_fkey(id, alt_text, caption, bucket, storage_path, variants)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Não foi possível ler o evento.");
  if (!data) return null;
  const body = parseRichText(data.body);
  const [cover] = data.cover ? await toOptions(supabase, [data.cover]) : [];
  const start = isoToLisbonInput(data.starts_at);
  const end = data.ends_at ? isoToLisbonInput(data.ends_at) : null;
  return {
    id: data.id,
    title: data.title,
    excerpt: data.excerpt ?? "",
    body: body.ok ? body.doc : { type: "doc", content: [] },
    slug: data.slug,
    activityId: data.activity_id ?? "",
    locationId: data.location_id ?? "",
    locationNote: data.location_note ?? "",
    allDay: data.all_day,
    isFeatured: data.is_featured,
    start: data.all_day ? { date: start.date, time: "" } : start,
    end: end && data.all_day ? { date: end.date, time: "" } : end,
    cover: cover ?? null,
    status: data.status,
    publishedAt: data.published_at,
    display: displayStatus(data.status, data.published_at, new Date()),
    canDelete: hasMinRole(session.role, "direcao") || data.created_by === session.id,
  };
}

export async function locationOptions(supabase: Db): Promise<{ value: string; label: string }[]> {
  const { data, error } = await supabase.from("locations").select("id, name").order("name");
  if (error) throw new Error("Não foi possível ler os locais.");
  return (data ?? []).map((row) => ({ value: row.id, label: row.name }));
}

/** Eventos para o campo "Evento" (do mais recente para o mais antigo, no máximo 200). */
export async function eventOptions(supabase: Db): Promise<{ value: string; label: string }[]> {
  const { data, error } = await supabase
    .from("events")
    .select("id, title, starts_at")
    .order("starts_at", { ascending: false })
    .limit(200);
  if (error) throw new Error("Não foi possível ler os eventos.");
  return (data ?? []).map((row) => ({
    value: row.id,
    label: `${row.title} (${formatNewsDate(row.starts_at)})`,
  }));
}
