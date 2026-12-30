import { cacheLife, cacheTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";
import { publicMediaUrl, PUBLIC_BUCKET } from "@/lib/media";
import {
  formatDayMonth,
  formatNewsDate,
  formatTime,
  lisbonDate,
  lisbonDayStart,
  weekdayLabel,
} from "@/lib/format/dates";
import { formatResult, VENUE_LABEL, type MatchVenue } from "@/lib/data/results";
import { scheduleVisibility } from "@/lib/data/schedule";
import type {
  ActivityDetail,
  ActivitySummary,
  BoardMember,
  ContactItem,
  EventDetail,
  EventSummary,
  GalleryDetail,
  GallerySummary,
  HomeContent,
  NewsDetail,
  NewsSummary,
  PageDetail,
  Photo,
  Place,
} from "@/lib/data/types";
import type { SectionKind } from "@/lib/activities/sections";
import { SITE_NAME } from "@/lib/site";

/**
 * Leituras públicas do site. Usam o cliente sem sessão (o RLS só deixa ver o
 * que está publicado) e filtram de novo aqui, para que uma política mal
 * configurada não exponha rascunhos. Ficam em cache alguns minutos; as tags
 * permitem à Fase 6 atualizar o site no momento em que a direção publica.
 */

export const NEWS_PER_PAGE = 12;

export type MediaRow = {
  storage_path: string;
  bucket: string;
  alt_text: string;
  width: number | null;
  height: number | null;
  caption: string | null;
  is_public: boolean;
} | null;

const MEDIA = "storage_path, bucket, alt_text, width, height, caption, is_public";

/** Endereço de uma fotografia, ou null quando não pode ser mostrada. */
export type PhotoUrl = (row: NonNullable<MediaRow>) => string | null;

/** No site público só se mostram fotografias públicas, do bucket público. */
const publicPhotoUrl: PhotoUrl = (row) =>
  row.is_public && row.bucket === PUBLIC_BUCKET ? publicMediaUrl(row.storage_path) : null;

function toPhoto(row: MediaRow, url: PhotoUrl = publicPhotoUrl): Photo | undefined {
  if (!row || !row.width || !row.height) return undefined;
  const src = url(row);
  if (!src) return undefined;
  const caption = row.caption?.trim();
  return {
    src,
    // A legenda serve de texto para quem não vê a imagem (as fotografias antigas
    // podem ter só alt_text). Sem nenhum, a imagem conta como decorativa.
    alt: caption || row.alt_text.trim(),
    width: row.width,
    height: row.height,
    ...(caption ? { caption } : {}),
    ...(row.is_public && row.bucket === PUBLIC_BUCKET ? {} : { unoptimized: true }),
  };
}

type LocationRow = { name: string; address: string | null; maps_url: string | null } | null;

function toPlace(row: LocationRow): Place | null {
  return row ? { name: row.name, address: row.address, mapsUrl: row.maps_url } : null;
}

function fail(what: string, error: { message: string }): never {
  throw new Error(`Não foi possível carregar ${what}: ${error.message}`);
}

function nowIso() {
  return new Date().toISOString();
}

/**
 * De onde vêm os dados de uma página de detalhe. O site público usa o cliente
 * sem sessão, só o que está publicado e só fotografias públicas; a
 * pré-visualização (src/lib/data/preview.ts) usa a sessão da equipa, inclui
 * rascunhos e assina as fotografias privadas.
 */
export type Reader = {
  db: SupabaseClient<Database>;
  publishedOnly: boolean;
  /** Prepara os endereços das fotografias que a página vai mostrar. */
  photoUrls: (rows: MediaRow[]) => Promise<PhotoUrl>;
};

function publicReader(): Reader {
  return {
    db: createPublicClient(),
    publishedOnly: true,
    photoUrls: async () => publicPhotoUrl,
  };
}

// ---------------------------------------------------------------------------
// Atividades
// ---------------------------------------------------------------------------

const ACTIVITY_SUMMARY = `slug, name, category, operating_status, summary,
  cover:media!activities_cover_media_id_fkey(${MEDIA})`;

type ActivityRow = {
  slug: string;
  name: string;
  category: ActivitySummary["category"];
  operating_status: ActivitySummary["operatingStatus"];
  summary: string | null;
  cover: MediaRow;
};

function toActivity(row: ActivityRow): ActivitySummary {
  const photo = toPhoto(row.cover);
  return {
    slug: row.slug,
    name: row.name,
    category: row.category,
    operatingStatus: row.operating_status,
    summary: row.summary,
    ...(photo ? { photo } : {}),
  };
}

export async function listActivities(): Promise<ActivitySummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("activities");
  const { data, error } = await createPublicClient()
    .from("activities")
    .select(ACTIVITY_SUMMARY)
    .eq("status", "published")
    .lte("published_at", nowIso())
    .order("sort_order")
    // O mesmo desempate do painel, para a ordem ser igual nos dois lados.
    .order("created_at")
    .order("id");
  if (error) fail("as atividades", error);
  return (data as unknown as ActivityRow[]).map(toActivity);
}

export async function getActivity(slug: string): Promise<ActivityDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("activities", `activity:${slug}`, "events", "news");
  const db = createPublicClient();
  const { data, error } = await db
    .from("activities")
    .select(
      `id, ${ACTIVITY_SUMMARY}, body, seo_title, seo_description,
       location:locations!activities_location_id_fkey(name, address, maps_url)`,
    )
    .eq("slug", slug)
    .eq("status", "published")
    .lte("published_at", nowIso())
    .maybeSingle();
  if (error) fail("a atividade", error);
  if (!data) return null;
  const row = data as unknown as ActivityRow & {
    id: string;
    body: unknown;
    seo_title: string | null;
    seo_description: string | null;
    location: LocationRow;
  };

  const [schedules, teams, staff, results, events, news, sections] = await Promise.all([
    db
      .from("schedules")
      .select(
        `weekday, start_time, end_time, notes, valid_from, valid_until,
         team:teams!schedules_team_id_fkey(name),
         location:locations!schedules_location_id_fkey(name)`,
      )
      .eq("activity_id", row.id)
      .eq("status", "published")
      .lte("published_at", nowIso())
      .order("weekday")
      .order("start_time"),
    db
      .from("teams")
      .select("name, age_group, season, competition")
      .eq("activity_id", row.id)
      .eq("is_active", true)
      .order("sort_order")
      .order("created_at")
      .order("id"),
    db
      .from("activity_staff")
      .select(
        `role_label, person:people!activity_staff_person_id_fkey(name, is_public,
         photo:media!people_photo_media_id_fkey(${MEDIA}))`,
      )
      .eq("activity_id", row.id)
      .order("sort_order")
      .order("created_at")
      .order("id"),
    db
      .from("results")
      .select(
        `played_on, opponent, venue, score_for, score_against, result_text, competition,
         team:teams!results_team_id_fkey!inner(name, activity_id)`,
      )
      .eq("team.activity_id", row.id)
      .eq("status", "published")
      .lte("published_at", nowIso())
      .order("played_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(60),
    queryEvents({ activityId: row.id, upcoming: true, limit: 20 }),
    db
      .from("news")
      .select(NEWS_SUMMARY)
      .eq("activity_id", row.id)
      .eq("status", "published")
      .lte("published_at", nowIso())
      .order("published_at", { ascending: false })
      .limit(6),
    db
      .from("activity_sections")
      .select(
        `kind, title, league_name, league_position, league_points, league_played, league_url,
         league_updated_on, items:activity_section_items(title, detail, date_label, rating, is_next,
         is_public, photo:media!activity_section_items_photo_media_id_fkey(${MEDIA}))`,
      )
      .eq("activity_id", row.id)
      .eq("is_visible", true)
      .order("sort_order")
      .order("created_at")
      .order("sort_order", { referencedTable: "activity_section_items" })
      .order("created_at", { referencedTable: "activity_section_items" })
      .order("id", { referencedTable: "activity_section_items" }),
  ]);
  if (schedules.error) fail("os horários", schedules.error);
  if (teams.error) fail("as equipas", teams.error);
  if (staff.error) fail("os responsáveis", staff.error);
  if (results.error) fail("os resultados", results.error);
  if (news.error) fail("as notícias", news.error);
  if (sections.error) fail("os separadores", sections.error);

  const today = lisbonDate(new Date());
  type ScheduleRow = {
    weekday: number;
    start_time: string;
    end_time: string;
    notes: string | null;
    team: { name: string } | null;
    location: { name: string } | null;
  };
  type ResultRow = {
    played_on: string;
    opponent: string | null;
    venue: MatchVenue | null;
    score_for: number | null;
    score_against: number | null;
    result_text: string | null;
    competition: string | null;
    team: { name: string };
  };
  type StaffRow = {
    role_label: string;
    person: { name: string; is_public: boolean; photo: MediaRow } | null;
  };

  return {
    ...toActivity(row),
    body: row.body,
    location: toPlace(row.location),
    schedules: (
      schedules.data as unknown as (ScheduleRow & {
        valid_from?: string | null;
        valid_until?: string | null;
      })[]
    )
      .map((s) => ({
        ...s,
        visibility: scheduleVisibility(s.valid_from ?? null, s.valid_until ?? null, today),
      }))
      .filter((s) => s.visibility !== "hidden")
      .map((s) => ({
        weekday: weekdayLabel(s.weekday),
        from: s.visibility === "upcoming" && s.valid_from ? formatDayMonth(s.valid_from) : null,
        start: formatTime(s.start_time),
        end: formatTime(s.end_time),
        team: s.team?.name ?? null,
        place: s.location?.name ?? null,
        notes: s.notes,
      })),
    teams: teams.data.map((t) => ({
      name: t.name,
      ageGroup: t.age_group,
      season: t.season,
      competition: t.competition,
    })),
    staff: (staff.data as unknown as StaffRow[])
      .filter((s) => s.person?.is_public)
      .map((s) => ({
        name: s.person!.name,
        role: s.role_label,
        photo: toPhoto(s.person!.photo) ?? null,
      })),
    results: (results.data as unknown as ResultRow[]).map((r) => ({
      playedOn: formatNewsDate(`${r.played_on}T12:00:00Z`),
      team: r.team.name,
      opponent: r.opponent,
      venue: r.venue ? VENUE_LABEL[r.venue] : null,
      score: formatResult({
        scoreFor: r.score_for,
        scoreAgainst: r.score_against,
        resultText: r.result_text,
      }),
      competition: r.competition,
    })),
    upcomingEvents: events,
    latestNews: (news.data as unknown as NewsRow[]).map((row) => toNews(row)),
    sections: sections.data.map((section) => ({
      kind: section.kind as SectionKind,
      title: section.title,
      standing:
        section.league_position === null
          ? null
          : {
              position: section.league_position,
              points: section.league_points,
              played: section.league_played,
              competition: section.league_name,
              url: section.league_url,
              updatedOn: section.league_updated_on
                ? formatNewsDate(`${section.league_updated_on}T12:00:00Z`)
                : null,
            },
      items: section.items
        .filter((item) => item.is_public)
        .map((item) => ({
          title: item.title,
          detail: item.detail,
          date: item.date_label,
          rating: item.rating,
          isNext: item.is_next,
          photo: toPhoto(item.photo) ?? null,
        })),
    })),
    seo: { title: row.seo_title, description: row.seo_description },
  };
}

// ---------------------------------------------------------------------------
// Eventos
// ---------------------------------------------------------------------------

const EVENT_SUMMARY = `slug, title, excerpt, starts_at, all_day, location_note,
  location:locations!events_location_id_fkey(name, address, maps_url),
  activity:activities!events_activity_id_fkey(slug, name),
  cover:media!events_cover_media_id_fkey(${MEDIA})`;

type EventRow = {
  slug: string;
  title: string;
  excerpt: string | null;
  starts_at: string;
  all_day: boolean;
  location_note: string | null;
  location: LocationRow;
  activity: { slug: string; name: string } | null;
  cover: MediaRow;
};

function toEvent(row: EventRow, url?: PhotoUrl): EventSummary {
  const photo = toPhoto(row.cover, url);
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    startsAt: row.starts_at,
    allDay: row.all_day,
    place: row.location?.name ?? row.location_note ?? null,
    activityName: row.activity?.name ?? null,
    ...(photo ? { photo } : {}),
  };
}

/**
 * Um evento é "próximo" desde o início do seu dia (hora de Lisboa) até
 * terminar: os eventos de hoje continuam na agenda durante todo o dia.
 */
async function queryEvents(options: {
  upcoming: boolean;
  limit?: number;
  activityId?: string;
  /** Só o evento escolhido no painel para abrir a página inicial. */
  featured?: boolean;
}): Promise<EventSummary[]> {
  const now = new Date();
  const dayStart = lisbonDayStart(now).toISOString();
  let query = createPublicClient()
    .from("events")
    .select(EVENT_SUMMARY)
    .eq("status", "published")
    .lte("published_at", now.toISOString());
  if (options.activityId) query = query.eq("activity_id", options.activityId);
  if (options.featured) query = query.eq("is_featured", true);
  query = options.upcoming
    ? query.or(`starts_at.gte.${dayStart},ends_at.gte.${now.toISOString()}`)
    : query.lt("starts_at", dayStart).or(`ends_at.is.null,ends_at.lt.${now.toISOString()}`);
  query = query.order("starts_at", { ascending: options.upcoming });
  if (options.limit) query = query.limit(options.limit);
  const { data, error } = await query;
  if (error) fail("a agenda", error);
  return (data as unknown as EventRow[]).map((row) => toEvent(row));
}

export async function listUpcomingEvents(limit?: number): Promise<EventSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("events");
  return queryEvents({ upcoming: true, limit });
}

/** O evento escolhido no painel para o destaque, enquanto estiver publicado e não terminar. */
export async function getFeaturedEvent(): Promise<EventSummary | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("events");
  return (await queryEvents({ upcoming: true, featured: true, limit: 1 }))[0] ?? null;
}

export async function listPastEvents(limit = 24): Promise<EventSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("events");
  return queryEvents({ upcoming: false, limit });
}

export async function getEvent(slug: string): Promise<EventDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("events", `event:${slug}`);
  return readEvent(publicReader(), slug);
}

export async function readEvent(reader: Reader, slug: string): Promise<EventDetail | null> {
  let query = reader.db
    .from("events")
    .select(`${EVENT_SUMMARY}, body, ends_at, seo_title, seo_description`)
    .eq("slug", slug);
  if (reader.publishedOnly) query = query.eq("status", "published").lte("published_at", nowIso());
  const { data, error } = await query.maybeSingle();
  if (error) fail("o evento", error);
  if (!data) return null;
  const row = data as unknown as EventRow & {
    body: unknown;
    ends_at: string | null;
    seo_title: string | null;
    seo_description: string | null;
  };
  const url = await reader.photoUrls([row.cover]);
  return {
    ...toEvent(row, url),
    body: row.body,
    endsAt: row.ends_at,
    location: toPlace(row.location),
    activitySlug: row.activity?.slug ?? null,
    seo: { title: row.seo_title, description: row.seo_description },
  };
}

// ---------------------------------------------------------------------------
// Notícias
// ---------------------------------------------------------------------------

const NEWS_SUMMARY = `slug, title, excerpt, published_at,
  activity:activities!news_activity_id_fkey(slug, name),
  cover:media!news_cover_media_id_fkey(${MEDIA})`;

type NewsRow = {
  slug: string;
  title: string;
  excerpt: string | null;
  published_at: string;
  activity: { slug: string; name: string } | null;
  cover: MediaRow;
};

function toNews(row: NewsRow, url?: PhotoUrl): NewsSummary {
  const photo = toPhoto(row.cover, url);
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    publishedAt: row.published_at,
    activityName: row.activity?.name ?? null,
    ...(photo ? { photo } : {}),
  };
}

export async function listNews(
  page: number,
  perPage = NEWS_PER_PAGE,
): Promise<{ items: NewsSummary[]; total: number }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("news");
  const safePage = Number.isInteger(page) && page >= 1 ? page : 1;
  const from = (safePage - 1) * perPage;
  const { data, error, count } = await createPublicClient()
    .from("news")
    .select(NEWS_SUMMARY, { count: "exact" })
    .eq("status", "published")
    .lte("published_at", nowIso())
    .order("published_at", { ascending: false })
    .range(from, from + perPage - 1);
  // Uma página para lá do fim responde com erro de intervalo: é uma lista vazia.
  if (error && error.code !== "PGRST103") fail("as notícias", error);
  return {
    items: error ? [] : (data as unknown as NewsRow[]).map((row) => toNews(row)),
    total: count ?? (error ? await countNews() : 0),
  };
}

async function countNews(): Promise<number> {
  const { count, error } = await createPublicClient()
    .from("news")
    .select("slug", { count: "exact", head: true })
    .eq("status", "published")
    .lte("published_at", nowIso());
  if (error) fail("as notícias", error);
  return count ?? 0;
}

export async function getNews(slug: string): Promise<NewsDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("news", `news:${slug}`);
  return readNews(publicReader(), slug);
}

export async function readNews(reader: Reader, slug: string): Promise<NewsDetail | null> {
  let query = reader.db
    .from("news")
    .select(`${NEWS_SUMMARY}, body, seo_title, seo_description, created_at`)
    .eq("slug", slug);
  if (reader.publishedOnly) query = query.eq("status", "published").lte("published_at", nowIso());
  const { data, error } = await query.maybeSingle();
  if (error) fail("a notícia", error);
  if (!data) return null;
  const row = data as unknown as NewsRow & {
    body: unknown;
    seo_title: string | null;
    seo_description: string | null;
    created_at: string;
  };
  const url = await reader.photoUrls([row.cover]);
  return {
    // Um rascunho ainda não tem data de publicação: mostra-se a de criação.
    ...toNews({ ...row, published_at: row.published_at ?? row.created_at }, url),
    body: row.body,
    activitySlug: row.activity?.slug ?? null,
    seo: { title: row.seo_title, description: row.seo_description },
  };
}

// ---------------------------------------------------------------------------
// Galerias
// ---------------------------------------------------------------------------

const GALLERY_SUMMARY = `id, slug, title, description, taken_on,
  cover:media!galleries_cover_media_id_fkey(${MEDIA})`;

type GalleryRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  taken_on: string | null;
  cover: MediaRow | null;
};

/**
 * Galerias sem capa escolhida usam a primeira fotografia (pela ordem do site).
 * Só consulta as fotografias das galerias que não têm capa.
 */
async function withFallbackCovers(
  db: SupabaseClient<Database>,
  rows: GalleryRow[],
): Promise<GalleryRow[]> {
  const missing = rows.filter((row) => !row.cover).map((row) => row.id);
  if (missing.length === 0) return rows;
  const { data, error } = await db
    .from("gallery_items")
    .select(`gallery_id, media:media!gallery_items_media_id_fkey(${MEDIA})`)
    .in("gallery_id", missing)
    .order("position")
    .order("created_at")
    .order("media_id");
  if (error) fail("as capas das galerias", error);
  const first = new Map<string, MediaRow>();
  for (const item of data as unknown as { gallery_id: string; media: MediaRow }[])
    if (!first.has(item.gallery_id)) first.set(item.gallery_id, item.media);
  return rows.map((row) => (row.cover ? row : { ...row, cover: first.get(row.id) ?? null }));
}

function toGallery(row: GalleryRow, url?: PhotoUrl): GallerySummary {
  const photo = row.cover ? toPhoto(row.cover, url) : undefined;
  return {
    slug: row.slug,
    title: row.title,
    description: row.description,
    takenOn: row.taken_on,
    ...(photo ? { photo } : {}),
  };
}

export async function listGalleries(): Promise<GallerySummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("galleries");
  const db = createPublicClient();
  const { data, error } = await db
    .from("galleries")
    .select(GALLERY_SUMMARY)
    .eq("status", "published")
    .lte("published_at", nowIso())
    .order("taken_on", { ascending: false, nullsFirst: false })
    .order("published_at", { ascending: false });
  if (error) fail("as galerias", error);
  return (await withFallbackCovers(db, data as unknown as GalleryRow[])).map((row) =>
    toGallery(row),
  );
}

export async function getGallery(slug: string): Promise<GalleryDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("galleries", `gallery:${slug}`);
  return readGallery(publicReader(), slug);
}

export async function readGallery(reader: Reader, slug: string): Promise<GalleryDetail | null> {
  const db = reader.db;
  let query = db
    .from("galleries")
    .select(`${GALLERY_SUMMARY}, seo_title, seo_description`)
    .eq("slug", slug);
  if (reader.publishedOnly) query = query.eq("status", "published").lte("published_at", nowIso());
  const { data, error } = await query.maybeSingle();
  if (error) fail("a galeria", error);
  if (!data) return null;
  const row = data as unknown as GalleryRow & {
    seo_title: string | null;
    seo_description: string | null;
  };
  const items = await db
    .from("gallery_items")
    .select(`position, caption, media:media!gallery_items_media_id_fkey(${MEDIA})`)
    .eq("gallery_id", row.id)
    .order("position")
    .order("created_at")
    .order("media_id");
  if (items.error) fail("as fotografias", items.error);
  type ItemRow = { caption: string | null; media: MediaRow };
  const list = items.data as unknown as ItemRow[];
  // Sem capa escolhida, a capa é a primeira fotografia.
  const cover = row.cover ?? list[0]?.media ?? null;
  const url = await reader.photoUrls([cover, ...list.map((item) => item.media)]);
  return {
    ...toGallery({ ...row, cover }, url),
    items: list.flatMap((item) => {
      const photo = toPhoto(item.media, url);
      return photo ? [{ ...photo, caption: item.caption ?? photo.caption }] : [];
    }),
    seo: { title: row.seo_title, description: row.seo_description },
  };
}

// ---------------------------------------------------------------------------
// Páginas institucionais, contactos e direção
// ---------------------------------------------------------------------------

export async function getPage(key: string): Promise<PageDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("pages", `page:${key}`);
  return readPage(publicReader(), key);
}

export async function readPage(reader: Reader, key: string): Promise<PageDetail | null> {
  let query = reader.db
    .from("pages")
    .select(
      `key, title, summary, body, seo_title, seo_description,
       cover:media!pages_cover_media_id_fkey(${MEDIA})`,
    )
    .eq("key", key);
  if (reader.publishedOnly) query = query.eq("status", "published").lte("published_at", nowIso());
  const { data, error } = await query.maybeSingle();
  if (error) fail("a página", error);
  if (!data) return null;
  const row = data as unknown as {
    key: string;
    title: string;
    summary: string | null;
    body: unknown;
    seo_title: string | null;
    seo_description: string | null;
    cover: MediaRow;
  };
  const photo = toPhoto(row.cover, await reader.photoUrls([row.cover]));
  return {
    key: row.key,
    title: row.title,
    summary: row.summary,
    body: row.body,
    ...(photo ? { photo } : {}),
    seo: { title: row.seo_title, description: row.seo_description },
  };
}

export async function listContacts(): Promise<ContactItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("contacts");
  const { data, error } = await createPublicClient()
    .from("contact_information")
    .select("kind, label, value, url")
    .eq("is_public", true)
    .order("sort_order")
    .order("label");
  if (error) fail("os contactos", error);
  return data.map((c) => ({
    kind: c.kind,
    label: c.label,
    value: c.value,
    ...(c.url ? { href: c.url } : {}),
  }));
}

export async function listBoard(): Promise<BoardMember[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("board");
  const { data, error } = await createPublicClient()
    .from("board_members")
    .select("position, term_label, person:people!board_members_person_id_fkey(name, is_public)")
    .order("sort_order")
    .order("created_at")
    .order("id");
  if (error) fail("a direção", error);
  type Row = {
    position: string;
    term_label: string;
    person: { name: string; is_public: boolean } | null;
  };
  return (data as unknown as Row[])
    .filter((m) => m.person?.is_public)
    .map((m) => ({ name: m.person!.name, position: m.position, termLabel: m.term_label }));
}

// ---------------------------------------------------------------------------
// Página inicial
// ---------------------------------------------------------------------------

export async function getHomeContent(): Promise<HomeContent> {
  "use cache";
  cacheLife("minutes");
  cacheTag("activities", "events", "news", "pages", "contacts");
  const [activities, chosen, events, news, contacts] = await Promise.all([
    listActivities(),
    getFeaturedEvent(),
    listUpcomingEvents(4),
    listNews(1, 3),
    listContacts(),
  ]);

  let featured: HomeContent["featured"];
  const event = chosen ?? events[0];
  if (event) featured = { kind: "event", item: event };
  else if (news.items[0]) featured = { kind: "news", item: news.items[0] };
  else {
    const intro = await getPage("apresentacao");
    featured = intro
      ? {
          kind: "intro",
          title: intro.title,
          text: intro.summary,
          ...(intro.photo ? { photo: intro.photo } : {}),
        }
      : { kind: "intro", title: SITE_NAME, text: null };
  }

  return { featured, activities, events, news: news.items, contacts };
}

// ---------------------------------------------------------------------------
// Mapa do site
// ---------------------------------------------------------------------------

export type SitemapEntry = { path: string; lastModified: string };

const SITEMAP_SOURCES = [
  { table: "news", prefix: "/noticias" },
  { table: "events", prefix: "/agenda" },
  { table: "galleries", prefix: "/galeria" },
  { table: "activities", prefix: "/atividades" },
] as const;

/** Endereços de tudo o que está publicado, com a data da última alteração. */
export async function listSitemapEntries(): Promise<SitemapEntry[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("news", "events", "galleries", "activities");
  const client = createPublicClient();
  const now = nowIso();
  const lists = await Promise.all(
    SITEMAP_SOURCES.map(async ({ table, prefix }) => {
      const { data, error } = await client
        .from(table)
        .select("slug, updated_at")
        .eq("status", "published")
        .lte("published_at", now)
        .order("updated_at", { ascending: false })
        .limit(1000);
      if (error) fail("o mapa do site", error);
      return (data as { slug: string; updated_at: string }[]).map((row) => ({
        path: `${prefix}/${row.slug}`,
        lastModified: row.updated_at,
      }));
    }),
  );
  return lists.flat();
}
