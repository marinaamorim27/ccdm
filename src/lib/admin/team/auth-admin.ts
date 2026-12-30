import "server-only";
import { accountStatus, sortTeam, type TeamMember } from "@/lib/admin/team/rules";
import { isRole } from "@/lib/auth/roles";
import type { StaffSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/*
 * Único sítio do painel que usa a chave secreta para gerir contas do Auth.
 * Cada função recebe a sessão já verificada (requireStaff/actionGuard "admin")
 * e volta a confirmar que é de um administrador com verificação em dois
 * passos. Alterações a função, estado e nome NÃO passam por aqui: fazem-se com
 * a sessão do administrador, sujeitas ao RLS e ao trigger da base de dados.
 */

export function assertAdmin(session: StaffSession): void {
  if (session.role !== "admin" || session.aal !== "aal2") {
    throw new Error("Operação reservada a administradores com verificação em dois passos.");
  }
}

type AuthUser = {
  id: string;
  email?: string;
  invited_at?: string | null;
  last_sign_in_at?: string | null;
};

async function allAuthUsers(): Promise<AuthUser[]> {
  const admin = createAdminClient();
  const users: AuthUser[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 200) return users;
  }
}

/** A equipa: contas do Auth com o perfil de cada uma (lido com a sessão do administrador). */
export async function listTeam(session: StaffSession): Promise<TeamMember[]> {
  assertAdmin(session);
  const supabase = await createClient();
  const [users, { data: profiles, error }] = await Promise.all([
    allAuthUsers(),
    supabase.from("profiles").select("id, full_name, role, is_active"),
  ]);
  if (error) throw error;
  const byId = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const now = new Date();
  const members: TeamMember[] = [];
  for (const user of users) {
    const profile = byId.get(user.id);
    if (!profile || !isRole(profile.role)) continue;
    members.push({
      id: user.id,
      email: user.email ?? "",
      fullName: profile.full_name,
      role: profile.role,
      status: accountStatus(
        {
          isActive: profile.is_active,
          invitedAt: user.invited_at ?? null,
          lastSignInAt: user.last_sign_in_at ?? null,
        },
        now,
      ),
      invitedAt: user.invited_at ?? null,
    });
  }
  return sortTeam(members);
}

export async function findUserByEmail(
  session: StaffSession,
  email: string,
): Promise<{ id: string } | null> {
  assertAdmin(session);
  const target = email.trim().toLowerCase();
  const found = (await allAuthUsers()).find((user) => user.email?.toLowerCase() === target);
  return found ? { id: found.id } : null;
}

/** Envia o convite (modelo supabase/templates/convite.html, ligação válida 24 horas). */
export async function inviteUser(
  session: StaffSession,
  email: string,
): Promise<{ id: string } | { error: string }> {
  assertAdmin(session);
  const { data, error } = await createAdminClient().auth.admin.inviteUserByEmail(email);
  if (error || !data.user) return { error: error?.message ?? "sem utilizador" };
  return { id: data.user.id };
}

/** Apaga uma conta convidada que nunca entrou (o perfil sai em cascata). */
export async function deleteInvitedUser(session: StaffSession, id: string): Promise<boolean> {
  assertAdmin(session);
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.getUserById(id);
  // Só um convite por aceitar: com convite enviado e sem nunca ter entrado.
  // Uma conta criada de outra forma (ex.: a primeira, por SQL) nunca é apagada aqui.
  if (error || !data.user || !data.user.invited_at || data.user.last_sign_in_at) return false;
  const { error: deleteError } = await admin.auth.admin.deleteUser(id);
  return !deleteError;
}

/**
 * Bloqueia (ou desbloqueia) a conta no Auth: deixa de poder entrar e de
 * renovar a sessão. As sessões já abertas ficam sem acesso no pedido
 * seguinte, porque o perfil desativado é verificado em cada pedido.
 */
export async function setBanned(
  session: StaffSession,
  id: string,
  banned: boolean,
): Promise<boolean> {
  assertAdmin(session);
  const { error } = await createAdminClient().auth.admin.updateUserById(id, {
    ban_duration: banned ? "876000h" : "none",
  });
  return !error;
}

/** Envia de novo o convite a quem nunca entrou (nova ligação, válida 24 horas). */
export async function resendInvite(session: StaffSession, id: string): Promise<boolean> {
  assertAdmin(session);
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.getUserById(id);
  if (error || !data.user?.email || data.user.last_sign_in_at) return false;
  const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(data.user.email);
  return !inviteError;
}
