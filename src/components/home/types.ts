import type { OperatingStatus } from "@/lib/activities/status";

/**
 * Conteúdo da página inicial. Nas propostas vem de dados de exemplo; na
 * Fase 6 passa a vir da base de dados, sem mudar os componentes.
 */
export type Photo = {
  src: string;
  srcSmall?: string;
  alt: string;
  width: number;
  height: number;
  credit?: string;
};

export type HomeActivity = {
  slug: string;
  name: string;
  category: "desporto" | "cultura" | "outro";
  operatingStatus: OperatingStatus;
  summary: string;
  photo?: Photo;
};

export type HomeEvent = {
  slug: string;
  title: string;
  startsAt: string;
  place: string | null;
  activityName: string | null;
};

export type HomeNews = {
  slug: string;
  title: string;
  excerpt: string | null;
  publishedAt: string;
  photo?: Photo;
};

export type HomeFeatured =
  | { kind: "event"; item: HomeEvent; text: string | null; photo?: Photo }
  | { kind: "news"; item: HomeNews }
  | { kind: "intro"; title: string; text: string; photo?: Photo };

export type HomeContent = {
  featured: HomeFeatured;
  activities: HomeActivity[];
  events: HomeEvent[];
  news: HomeNews[];
  membership: { title: string; text: string; href: string; action: string };
  contacts: { label: string; value: string; href?: string }[];
};

export const SITE_NAME = "Centro Cultural e Desportivo de Macieira";

export const NAV_ITEMS: { href: string; label: string }[] = [
  { href: "/", label: "Início" },
  { href: "/atividades", label: "Atividades" },
  { href: "/agenda", label: "Agenda" },
  { href: "/noticias", label: "Notícias" },
  { href: "/galeria", label: "Galeria" },
  { href: "/sobre", label: "Sobre" },
  { href: "/contactos", label: "Contactos" },
];

export const CATEGORY_LABEL: Record<HomeActivity["category"], string> = {
  desporto: "Desporto",
  cultura: "Cultura",
  outro: "Comunidade",
};
