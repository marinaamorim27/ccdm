import "server-only";
import type { ActivityLink } from "@/lib/admin/nav";
import type { OperatingStatus } from "@/lib/activities/status";
import type { SectionKind } from "@/lib/activities/sections";
import type { PhotoOption } from "@/lib/admin/media/options";
import { toOptions, type MediaRow } from "@/lib/admin/media/queries";
import type { Db } from "@/lib/admin/media/types";
import { displayStatus, type ContentStatus, type DisplayStatus } from "@/lib/admin/status";
import { hasMinRole } from "@/lib/auth/roles";
import type { StaffSession } from "@/lib/auth/session";
import { parseRichText, type RichTextDoc } from "@/lib/richtext/schema";
import type { ActivityCategory } from "@/lib/data/types";

export type ActivityListItem = {
  id: string;
  name: string;
  category: ActivityCategory;
  operatingStatus: OperatingStatus;
  display: DisplayStatus;
};

export async function listActivitiesAdmin(supabase: Db): Promise<ActivityListItem[]> {
  const { data, error } = await supabase
    .from("activities")
    .select("id, name, category, operating_status, status, published_at")
    .order("sort_order")
    .order("created_at")
    .order("id");
  if (error) throw new Error("Não foi possível ler as atividades.");
  const now = new Date();
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    operatingStatus: row.operating_status,
    display: displayStatus(row.status, row.published_at, now),
  }));
}

/** As atividades para o menu do painel. Se a leitura falhar, o menu fica sem elas. */
export async function activityLinks(supabase: Db): Promise<ActivityLink[]> {
  const { data, error } = await supabase
    .from("activities")
    .select("id, name")
    .order("sort_order")
    .order("created_at")
    .order("id");
  if (error) console.error("menu do painel: não foi possível ler as atividades", error.message);
  return data ?? [];
}

export type TeamAdmin = {
  id: string;
  name: string;
  ageGroup: string;
  season: string;
  competition: string;
  notes: string;
  isActive: boolean;
};

export type ScheduleAdmin = {
  id: string;
  weekday: number;
  startTime: string;
  endTime: string;
  teamId: string;
  teamName: string | null;
  locationId: string;
  locationName: string | null;
  notes: string;
  validFrom: string;
  validUntil: string;
  status: ContentStatus;
  display: DisplayStatus;
  canDelete: boolean;
};

export type StaffAdmin = {
  id: string;
  personId: string;
  personName: string;
  isPublic: boolean;
  roleLabel: string;
};

export type SectionItemAdmin = {
  id: string;
  title: string;
  detail: string;
  dateLabel: string;
  rating: number | null;
  isNext: boolean;
  isPublic: boolean;
  photo: PhotoOption | null;
};

export type PageSectionAdmin = {
  id: string;
  kind: SectionKind;
  title: string;
  isVisible: boolean;
  /** Campos da classificação, prontos para o formulário. */
  league: Record<
    "league_name" | "league_position" | "league_points" | "league_played" | "league_url",
    string
  >;
  items: SectionItemAdmin[];
};

export type ActivityEditable = {
  id: string;
  name: string;
  category: ActivityCategory;
  operatingStatus: OperatingStatus;
  summary: string;
  body: RichTextDoc;
  locationId: string;
  slug: string;
  cover: PhotoOption | null;
  status: ContentStatus;
  publishedAt: string | null;
  display: DisplayStatus;
  /** Só a direção altera os dados, as equipas e os responsáveis. */
  canEdit: boolean;
  counts: { teams: number; schedules: number; staff: number };
  teams: TeamAdmin[];
  schedules: ScheduleAdmin[];
  staff: StaffAdmin[];
  sections: PageSectionAdmin[];
};

const hhmm = (value: string) => value.slice(0, 5);

export async function getActivityAdmin(
  supabase: Db,
  session: StaffSession,
  id: string,
): Promise<ActivityEditable | null> {
  const { data, error } = await supabase
    .from("activities")
    .select(
      "id, name, category, operating_status, summary, body, location_id, slug, status, published_at, cover:media!activities_cover_media_id_fkey(id, alt_text, caption, bucket, storage_path, variants)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Não foi possível ler a atividade.");
  if (!data) return null;

  const [teams, schedules, staff, sections] = await Promise.all([
    supabase
      .from("teams")
      .select("id, name, age_group, season, competition, notes, is_active")
      .eq("activity_id", id)
      .order("sort_order")
      .order("created_at")
      .order("id"),
    supabase
      .from("schedules")
      .select(
        `id, weekday, start_time, end_time, team_id, location_id, notes, valid_from, valid_until,
         status, published_at, created_by,
         team:teams!schedules_team_id_fkey(name),
         location:locations!schedules_location_id_fkey(name)`,
      )
      .eq("activity_id", id)
      .order("weekday")
      .order("start_time"),
    supabase
      .from("activity_staff")
      .select("id, role_label, person:people!activity_staff_person_id_fkey(id, name, is_public)")
      .eq("activity_id", id)
      .order("sort_order")
      .order("created_at")
      .order("id"),
    supabase
      .from("activity_sections")
      .select(
        "id, kind, title, is_visible, league_name, league_position, league_points, league_played, league_url, items:activity_section_items(id, title, detail, date_label, rating, is_next, is_public, photo:media!activity_section_items_photo_media_id_fkey(id, alt_text, caption, bucket, storage_path, variants))",
      )
      .eq("activity_id", id)
      .order("sort_order")
      .order("created_at")
      .order("id")
      .order("sort_order", { referencedTable: "activity_section_items" })
      .order("created_at", { referencedTable: "activity_section_items" })
      .order("id", { referencedTable: "activity_section_items" }),
  ]);
  if (teams.error || schedules.error || staff.error || sections.error)
    throw new Error("Não foi possível ler os dados da atividade.");
  const photos = await toOptions(
    supabase,
    sections.data.flatMap((row) => row.items.flatMap((item) => (item.photo ? [item.photo] : []))),
  );

  const now = new Date();
  const isDirecao = hasMinRole(session.role, "direcao");
  const body = parseRichText(data.body);
  const coverRow = (data as unknown as { cover: MediaRow | null }).cover;
  const [cover] = coverRow ? await toOptions(supabase, [coverRow]) : [];

  type ScheduleRow = {
    id: string;
    weekday: number;
    start_time: string;
    end_time: string;
    team_id: string | null;
    location_id: string | null;
    notes: string | null;
    valid_from: string | null;
    valid_until: string | null;
    status: ContentStatus;
    published_at: string | null;
    created_by: string | null;
    team: { name: string } | null;
    location: { name: string } | null;
  };
  type StaffRow = {
    id: string;
    role_label: string;
    person: { id: string; name: string; is_public: boolean } | null;
  };

  const teamList = (teams.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    ageGroup: row.age_group ?? "",
    season: row.season ?? "",
    competition: row.competition ?? "",
    notes: row.notes ?? "",
    isActive: row.is_active,
  }));
  const scheduleList = ((schedules.data ?? []) as unknown as ScheduleRow[]).map((row) => ({
    id: row.id,
    weekday: row.weekday,
    startTime: hhmm(row.start_time),
    endTime: hhmm(row.end_time),
    teamId: row.team_id ?? "",
    teamName: row.team?.name ?? null,
    locationId: row.location_id ?? "",
    locationName: row.location?.name ?? null,
    notes: row.notes ?? "",
    validFrom: row.valid_from ?? "",
    validUntil: row.valid_until ?? "",
    status: row.status,
    display: displayStatus(row.status, row.published_at, now),
    canDelete: isDirecao || row.created_by === session.id,
  }));
  const staffList = ((staff.data ?? []) as unknown as StaffRow[])
    .filter((row) => row.person)
    .map((row) => ({
      id: row.id,
      personId: row.person!.id,
      personName: row.person!.name,
      isPublic: row.person!.is_public,
      roleLabel: row.role_label,
    }));

  return {
    id: data.id,
    name: data.name,
    category: data.category,
    operatingStatus: data.operating_status,
    summary: data.summary ?? "",
    body: body.ok ? body.doc : { type: "doc", content: [] },
    locationId: data.location_id ?? "",
    slug: data.slug,
    cover: cover ?? null,
    status: data.status,
    publishedAt: data.published_at,
    display: displayStatus(data.status, data.published_at, now),
    canEdit: isDirecao,
    counts: { teams: teamList.length, schedules: scheduleList.length, staff: staffList.length },
    teams: teamList,
    schedules: scheduleList,
    staff: staffList,
    sections: (sections.data ?? []).map((row) => ({
      id: row.id,
      kind: row.kind as SectionKind,
      title: row.title,
      isVisible: row.is_visible,
      league: {
        league_name: row.league_name ?? "",
        league_position: String(row.league_position ?? ""),
        league_points: String(row.league_points ?? ""),
        league_played: String(row.league_played ?? ""),
        league_url: row.league_url ?? "",
      },
      items: row.items.map((item) => ({
        id: item.id,
        title: item.title,
        detail: item.detail ?? "",
        dateLabel: item.date_label ?? "",
        rating: item.rating,
        isNext: item.is_next,
        isPublic: item.is_public,
        photo: photos.find((photo) => photo.id === item.photo?.id) ?? null,
      })),
    })),
  };
}

/** Endereço atual da atividade (para atualizar a página certa do site). */
export async function activitySlug(supabase: Db, id: string): Promise<string | null> {
  const { data } = await supabase.from("activities").select("slug").eq("id", id).maybeSingle();
  return data?.slug ?? null;
}
