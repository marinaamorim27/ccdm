/** Funções da área de gestão (espelham a tabela public.roles). */
export const ROLES = ["editor", "direcao", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_RANK: Record<Role, number> = { editor: 10, direcao: 20, admin: 30 };

export const ROLE_LABEL: Record<Role, string> = {
  editor: "Editor",
  direcao: "Direção",
  admin: "Administrador",
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/**
 * Comparação usada APENAS para decidir o que mostrar na interface.
 * A permissão real é sempre verificada na base de dados (RLS).
 */
export function hasMinRole(role: Role, min: Role): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[min];
}
