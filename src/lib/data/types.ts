import type { SectionKind } from "@/lib/activities/sections";
import type { OperatingStatus } from "@/lib/activities/status";

/**
 * Formas dos conteúdos públicos, tal como os componentes os recebem. Vêm
 * todas de src/lib/data/public.ts (só conteúdo publicado).
 */
export type Photo = {
  src: string;
  alt: string;
  width: number;
  height: number;
  credit?: string;
  /** Fotografia privada vista na pré-visualização (URL assinado): não passa pelo otimizador de imagens. */
  unoptimized?: boolean;
};

export type ActivityCategory = "desporto" | "cultura" | "outro";

export type ActivitySummary = {
  slug: string;
  name: string;
  category: ActivityCategory;
  operatingStatus: OperatingStatus;
  summary: string | null;
  photo?: Photo;
};

export type EventSummary = {
  slug: string;
  title: string;
  excerpt: string | null;
  startsAt: string;
  allDay: boolean;
  place: string | null;
  activityName: string | null;
  photo?: Photo;
};

export type NewsSummary = {
  slug: string;
  title: string;
  excerpt: string | null;
  publishedAt: string;
  activityName: string | null;
  photo?: Photo;
};

export type Seo = { title: string | null; description: string | null };

export type Place = { name: string; address: string | null; mapsUrl: string | null };

export type ScheduleItem = {
  weekday: string;
  /** Data em que começa, quando ainda não está em vigor ("7 de setembro"). */
  from: string | null;
  start: string;
  end: string;
  team: string | null;
  place: string | null;
  notes: string | null;
};

export type TeamItem = {
  name: string;
  ageGroup: string | null;
  season: string | null;
  competition: string | null;
};

export type ResultItem = {
  playedOn: string;
  team: string;
  opponent: string | null;
  /** "Casa", "Fora" ou "Neutro". */
  venue: string | null;
  /** "3–1" ou o texto da classificação. */
  score: string;
  competition: string | null;
};

export type SectionItem = {
  title: string;
  detail: string | null;
  date: string | null;
  rating: number | null;
  isNext: boolean;
  /** Só nas pessoas, e só com autorização. */
  photo: Photo | null;
};

/** Separador escolhido no painel para a página da atividade. */
export type ActivitySection = {
  kind: SectionKind;
  title: string;
  items: SectionItem[];
  /** Só no separador da classificação, quando o lugar está preenchido. */
  standing: Standing | null;
};

export type Standing = {
  position: number;
  points: number | null;
  played: number | null;
  competition: string | null;
  url: string | null;
  updatedOn: string | null;
};

export type ActivityDetail = ActivitySummary & {
  body: unknown;
  location: Place | null;
  schedules: ScheduleItem[];
  teams: TeamItem[];
  staff: { name: string; role: string; photo: Photo | null }[];
  results: ResultItem[];
  upcomingEvents: EventSummary[];
  latestNews: NewsSummary[];
  sections: ActivitySection[];
  seo: Seo;
};

export type EventDetail = EventSummary & {
  body: unknown;
  endsAt: string | null;
  location: Place | null;
  activitySlug: string | null;
  seo: Seo;
};

export type NewsDetail = NewsSummary & {
  body: unknown;
  activitySlug: string | null;
  seo: Seo;
};

export type GallerySummary = {
  slug: string;
  title: string;
  description: string | null;
  takenOn: string | null;
  photo?: Photo;
};

export type GalleryDetail = GallerySummary & {
  items: (Photo & { caption: string | null })[];
  seo: Seo;
};

export type PageDetail = {
  key: string;
  title: string;
  summary: string | null;
  body: unknown;
  photo?: Photo;
  seo: Seo;
};

export type ContactItem = {
  kind: "email" | "phone" | "address" | "social" | "hours" | "other";
  label: string;
  value: string;
  href?: string;
};

export type BoardMember = { name: string; position: string; termLabel: string };

export type HomeFeatured =
  | { kind: "event"; item: EventSummary }
  | { kind: "news"; item: NewsSummary }
  | { kind: "intro"; title: string; text: string | null; photo?: Photo };

export type HomeContent = {
  featured: HomeFeatured;
  activities: ActivitySummary[];
  events: EventSummary[];
  news: NewsSummary[];
  contacts: ContactItem[];
};
