/**
 * Quem recebe o aviso de uma mensagem nova: contas com perfil ativo de Direção
 * ou Administrador, com email, que não estão bloqueadas nem por aceitar convite.
 */
export const NOTIFY_ROLES = ["direcao", "admin"] as const;

type ProfileRow = { id: string; role: string; is_active: boolean };
type AuthRow = {
  id: string;
  email?: string | null;
  banned_until?: string | null;
  last_sign_in_at?: string | null;
};

export function pickRecipients(
  profiles: ProfileRow[],
  users: AuthRow[],
  now = new Date(),
): string[] {
  const allowed = new Set(
    profiles
      .filter((p) => p.is_active && (NOTIFY_ROLES as readonly string[]).includes(p.role))
      .map((p) => p.id),
  );
  const emails = users
    .filter((u) => allowed.has(u.id) && u.email && u.last_sign_in_at)
    .filter((u) => !u.banned_until || new Date(u.banned_until) <= now)
    .map((u) => u.email!.toLowerCase());
  return [...new Set(emails)].sort();
}
