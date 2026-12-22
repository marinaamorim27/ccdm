import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { decideAccess, type AccessDecision } from "@/lib/auth/access";
import { LOGIN_PATH } from "@/lib/auth/redirect";
import { isRole, type Role } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

export type StaffSession = {
  id: string;
  email: string | null;
  fullName: string;
  role: Role;
  aal: "aal1" | "aal2";
  /** Tem a verificação em dois passos ativa (um fator TOTP confirmado). */
  hasVerifiedFactor: boolean;
};

type SessionState = {
  decision: AccessDecision;
  session: StaffSession | null;
};

export const MFA_VERIFY_PATH = "/admin/verificacao";
export const MFA_ENROLL_PATH = "/admin/seguranca";
export const INACTIVE_PATH = "/admin/sem-acesso";

/**
 * Lê e valida a sessão uma vez por pedido (React cache).
 * O JWT é validado pelo Supabase (getClaims) e o perfil é lido da base de
 * dados com a sessão do próprio utilizador (sujeito a RLS).
 */
const loadSession = cache(
  async (): Promise<
    Omit<SessionState, "decision"> & { input: Parameters<typeof decideAccess>[0] }
  > => {
    // A sessão depende sempre do pedido: nunca pode ser pré-renderizada nem
    // partilhada entre visitantes. connection() garante isso antes de o
    // cliente Supabase ler cookies ou o relógio.
    await connection();
    const supabase = await createClient();
    const { data: claimsData, error } = await supabase.auth.getClaims();
    const claims = claimsData?.claims;

    if (error || !claims?.sub) {
      return {
        session: null,
        input: { hasSession: false, profile: null, aal: null, hasVerifiedFactor: false },
      };
    }

    const [{ data: profile }, { data: userData }] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, role, is_active")
        .eq("id", claims.sub)
        .maybeSingle(),
      supabase.auth.getUser(),
    ]);

    const aal = claims.aal === "aal2" ? "aal2" : "aal1";
    const hasVerifiedFactor =
      userData?.user?.factors?.some((factor) => factor.status === "verified") ?? false;
    const role = profile && isRole(profile.role) ? profile.role : null;

    return {
      session:
        profile && role
          ? {
              id: claims.sub,
              email: (claims.email as string | undefined) ?? null,
              fullName: profile.full_name,
              role,
              aal,
              hasVerifiedFactor,
            }
          : null,
      input: {
        hasSession: true,
        profile: role ? { role, isActive: profile!.is_active } : null,
        aal,
        hasVerifiedFactor,
      },
    };
  },
);

export async function getAccess(minRole: Role = "editor"): Promise<SessionState> {
  const { session, input } = await loadSession();
  return { decision: decideAccess(input, minRole), session };
}

/**
 * Verificação obrigatória no servidor para cada página e Server Action da
 * área de gestão. Redireciona quando o acesso não é permitido.
 */
export async function requireStaff(minRole: Role = "editor"): Promise<StaffSession> {
  const { decision, session } = await getAccess(minRole);
  switch (decision.kind) {
    case "ok":
      return session!;
    case "login":
      redirect(LOGIN_PATH);
    case "inactive":
      redirect(INACTIVE_PATH);
    case "mfa_verify":
      redirect(MFA_VERIFY_PATH);
    case "mfa_enroll":
      redirect(MFA_ENROLL_PATH);
    case "forbidden":
      redirect("/admin?erro=sem-permissao");
  }
}

/** Sessão válida (qualquer estado), para as páginas de MFA e nova palavra-passe. */
export async function requireAuthenticated() {
  const { session, input } = await loadSession();
  if (!input.hasSession) redirect(LOGIN_PATH);
  return { session, input };
}
