import { hasMinRole, type Role } from "@/lib/auth/roles";

export type AccessInput = {
  hasSession: boolean;
  profile: { role: Role; isActive: boolean } | null;
  /** Nível atual da sessão (aal1 = palavra-passe; aal2 = com verificação em dois passos). */
  aal: "aal1" | "aal2" | null;
  hasVerifiedFactor: boolean;
};

export type AccessDecision =
  | { kind: "login" }
  | { kind: "inactive" }
  | { kind: "mfa_verify" }
  | { kind: "mfa_enroll" }
  | { kind: "forbidden" }
  | { kind: "ok"; role: Role };

/**
 * Decide o acesso a uma página da área de gestão.
 *   - Quem tem verificação em dois passos ativa tem de a usar em cada sessão.
 *   - Administradores são obrigados a ativá-la (decisão D5).
 */
export function decideAccess(input: AccessInput, minRole: Role = "editor"): AccessDecision {
  if (!input.hasSession) return { kind: "login" };
  if (!input.profile || !input.profile.isActive) return { kind: "inactive" };
  if (input.hasVerifiedFactor && input.aal !== "aal2") return { kind: "mfa_verify" };
  if (input.profile.role === "admin" && !input.hasVerifiedFactor) return { kind: "mfa_enroll" };
  if (!hasMinRole(input.profile.role, minRole)) return { kind: "forbidden" };
  return { kind: "ok", role: input.profile.role };
}
