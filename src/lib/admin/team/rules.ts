import { z } from "@/lib/zod";
import { parseWith, requiredText } from "@/lib/admin/fields";
import { isRole, type Role } from "@/lib/auth/roles";

/** Estado de uma conta da equipa, como aparece na página «Equipa». */
export type AccountStatus = "active" | "inactive" | "invited" | "expired";

export const ACCOUNT_STATUS_LABEL: Record<AccountStatus, string> = {
  active: "Ativa",
  inactive: "Desativada",
  invited: "Convite pendente",
  expired: "Convite expirado",
};

/** Validade da ligação do convite (igual a `otp_expiry` do Supabase). */
export const INVITE_VALID_HOURS = 24;

/**
 * Convite pendente: foi convidada e nunca entrou. Passadas 24 horas, a
 * ligação já não serve e o convite conta como expirado.
 */
export function accountStatus(
  input: { isActive: boolean; invitedAt: string | null; lastSignInAt: string | null },
  now: Date,
): AccountStatus {
  if (input.invitedAt && !input.lastSignInAt) {
    const age = now.getTime() - new Date(input.invitedAt).getTime();
    return age > INVITE_VALID_HOURS * 3_600_000 ? "expired" : "invited";
  }
  return input.isActive ? "active" : "inactive";
}

export type TeamMember = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  status: AccountStatus;
  invitedAt: string | null;
};

const GROUP: Record<AccountStatus, number> = { active: 0, invited: 1, expired: 1, inactive: 2 };

/** Ativas → convites → desativadas; por nome, e quem não tem nome fica no fim do grupo. */
export function sortTeam(members: TeamMember[]): TeamMember[] {
  return [...members].sort((a, b) => {
    const group = GROUP[a.status] - GROUP[b.status];
    if (group !== 0) return group;
    if (!a.fullName !== !b.fullName) return a.fullName ? -1 : 1;
    if (a.fullName && b.fullName) {
      const byName = a.fullName.localeCompare(b.fullName, "pt");
      if (byName !== 0) return byName;
    }
    return a.email.localeCompare(b.email, "pt");
  });
}

const nameField = requiredText(120, "Escreva o nome.", "O nome tem no máximo 120 caracteres.");

export const INVITE_FIELDS = ["full_name", "email", "role"] as const;

const inviteSchema = z.object({
  full_name: nameField,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Escreva um email válido." })),
  role: z.string().refine(isRole, { error: "Escolha a função." }),
});

export function parseInviteForm(fd: FormData) {
  return parseWith(inviteSchema, fd, INVITE_FIELDS);
}

export const NAME_FIELDS = ["full_name"] as const;

export function parseNameForm(fd: FormData) {
  return parseWith(z.object({ full_name: nameField }), fd, NAME_FIELDS);
}

export const TEAM_MESSAGES = {
  emailTaken: "Já existe uma conta com este email.",
  invited: (email: string) => `Convite enviado para ${email}.`,
  roleChanged: "Função alterada.",
  deactivated: "Conta desativada.",
  deactivatedNotBanned:
    "A conta foi desativada, mas não foi possível bloquear já o acesso. Tente desativar outra vez.",
  reactivated: "Conta reativada.",
  resent: "Convite reenviado.",
  cancelled: "Convite cancelado.",
  self: "Não pode alterar a sua própria função ou estado.",
  lastAdmin: "Tem de existir pelo menos um administrador ativo.",
  denied: "Não tem permissão para fazer esta alteração.",
  failed: "Não foi possível guardar. Tente de novo.",
  nameSaved: "Nome guardado.",
  passwordLink: (email: string) => `Enviámos uma ligação para ${email}.`,
  missingName: "Escreva o seu nome em «A minha conta» para aparecer no histórico.",
} as const;

/**
 * Depois de desativar o perfil, o acesso é bloqueado no Auth. Se o bloqueio
 * falhar, a conta já está desativada (o perfil é verificado em cada pedido),
 * mas é preciso dizê-lo com verdade e pedir para repetir.
 */
export function deactivationMessage(banned: boolean): string | null {
  return banned ? null : TEAM_MESSAGES.deactivatedNotBanned;
}

/** Traduz os erros da base de dados ao alterar um perfil (trigger guard_profile_update e RLS). */
export function profileErrorMessage(error: { code?: string; message?: string } | null): string {
  if (error?.code === "23514") return TEAM_MESSAGES.lastAdmin;
  if (error?.code === "42501")
    return error.message?.includes("própria") ? TEAM_MESSAGES.self : TEAM_MESSAGES.denied;
  return TEAM_MESSAGES.failed;
}
