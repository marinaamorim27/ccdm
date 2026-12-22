import { hasMinRole, type Role } from "@/lib/auth/roles";

export type AdminNavItem = { href: string; label: string; minRole: Role };

/** Secções do painel. Esconder uma secção não protege nada: o servidor e o RLS decidem. */
export const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin", label: "Início", minRole: "editor" },
  { href: "/admin/noticias", label: "Notícias", minRole: "editor" },
  { href: "/admin/eventos", label: "Eventos", minRole: "editor" },
  { href: "/admin/fotografias", label: "Fotografias", minRole: "editor" },
  { href: "/admin/galerias", label: "Galerias", minRole: "editor" },
  { href: "/admin/atividades", label: "Atividades", minRole: "editor" },
  { href: "/admin/resultados", label: "Resultados", minRole: "editor" },
  { href: "/admin/locais", label: "Locais", minRole: "editor" },
  { href: "/admin/pessoas", label: "Pessoas", minRole: "direcao" },
  { href: "/admin/direcao", label: "Direção", minRole: "direcao" },
];

export function navFor(role: Role): AdminNavItem[] {
  return ADMIN_NAV.filter((item) => hasMinRole(role, item.minRole));
}
