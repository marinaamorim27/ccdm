import type { ActivityCategory } from "@/lib/data/types";

/** Textos fixos da interface (não são conteúdos geridos pela direção). */
export const SITE_NAME = "Centro Cultural e Desportivo de Macieira";
export const SITE_SHORT_NAME = "CCDM";

export const NAV_ITEMS: { href: string; label: string }[] = [
  { href: "/", label: "Início" },
  { href: "/atividades", label: "Atividades" },
  { href: "/agenda", label: "Agenda" },
  { href: "/noticias", label: "Notícias" },
  { href: "/galeria", label: "Galeria" },
  { href: "/sobre", label: "Sobre" },
  { href: "/contactos", label: "Contactos" },
];

export const CATEGORY_LABEL: Record<ActivityCategory, string> = {
  desporto: "Desporto",
  cultura: "Cultura",
  outro: "Comunidade",
};

/** Ser sócio é só um pedido de adesão (D7): a direção responde. */
export const MEMBERSHIP = {
  title: "Ser sócio",
  text: "Faça o pedido de adesão. A direção entra em contacto para explicar as quotas e os próximos passos.",
  href: "/contactos?assunto=socio",
  action: "Pedir adesão",
};

export const PENDING_TEXT = "Informação em preparação.";
