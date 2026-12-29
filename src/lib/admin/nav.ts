import { hasMinRole, type Role } from "@/lib/auth/roles";

/** Grupos do menu; `null` fica no topo, sem título. */
export type AdminNavGroup = "Publicar" | "Clube" | "Site" | "Gestão" | null;

export type AdminNavItem = { href: string; label: string; minRole: Role; group: AdminNavGroup };

/** Uma atividade na lista que se abre por baixo de "Atividades". */
export type ActivityLink = { id: string; name: string };

/** Secções do painel. Esconder uma secção não protege nada: o servidor e o RLS decidem. */
export const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin", label: "Início", minRole: "editor", group: null },
  { href: "/admin/mensagens", label: "Mensagens", minRole: "direcao", group: null },
  { href: "/admin/noticias", label: "Notícias", minRole: "editor", group: "Publicar" },
  { href: "/admin/eventos", label: "Eventos", minRole: "editor", group: "Publicar" },
  { href: "/admin/resultados", label: "Resultados", minRole: "editor", group: "Publicar" },
  { href: "/admin/galerias", label: "Galerias", minRole: "editor", group: "Publicar" },
  { href: "/admin/atividades", label: "Atividades", minRole: "editor", group: "Clube" },
  { href: "/admin/pessoas", label: "Pessoas", minRole: "direcao", group: "Clube" },
  { href: "/admin/direcao", label: "Direção", minRole: "direcao", group: "Clube" },
  { href: "/admin/locais", label: "Locais", minRole: "editor", group: "Clube" },
  { href: "/admin/paginas", label: "Páginas", minRole: "direcao", group: "Site" },
  { href: "/admin/contactos", label: "Contactos", minRole: "direcao", group: "Site" },
  { href: "/admin/fotografias", label: "Fotografias", minRole: "editor", group: "Site" },
  { href: "/admin/historico", label: "Histórico", minRole: "direcao", group: "Gestão" },
  { href: "/admin/equipa", label: "Equipa", minRole: "admin", group: "Gestão" },
  { href: "/admin/conta", label: "A minha conta", minRole: "editor", group: "Gestão" },
];

export function navFor(role: Role): AdminNavItem[] {
  return ADMIN_NAV.filter((item) => hasMinRole(role, item.minRole));
}

/** As entradas seguidas do mesmo grupo, pela ordem do menu. */
export function groupNav(items: AdminNavItem[]): { group: AdminNavGroup; items: AdminNavItem[] }[] {
  const groups: { group: AdminNavGroup; items: AdminNavItem[] }[] = [];
  for (const item of items) {
    const last = groups.at(-1);
    if (last && last.group === item.group) last.items.push(item);
    else groups.push({ group: item.group, items: [item] });
  }
  return groups;
}
