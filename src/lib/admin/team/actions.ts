"use server";

import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { CHECK_FIELDS, readUuid, type EntityFormState } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import {
  deleteInvitedUser,
  findUserByEmail,
  inviteUser,
  resendInvite,
  setBanned,
} from "@/lib/admin/team/auth-admin";
import {
  deactivationMessage,
  INVITE_FIELDS,
  parseInviteForm,
  profileErrorMessage,
  TEAM_MESSAGES,
} from "@/lib/admin/team/rules";
import { isRole } from "@/lib/auth/roles";
import type { StaffSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type InviteValues = Record<(typeof INVITE_FIELDS)[number], string>;
export type InviteFormState = EntityFormState<InviteValues>;

const TEAM_PATH = "/admin/equipa";

/** Convida uma pessoa para a equipa com a função escolhida. Só administradores. */
export async function inviteMember(_: InviteFormState, fd: FormData): Promise<InviteFormState> {
  const parsed = parseInviteForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): InviteFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });

  const guard = await actionGuard("admin");
  if (!guard.ok) return fail(guard.message);
  if (!parsed.ok) return fail(CHECK_FIELDS, parsed.fieldErrors);
  const { session } = guard;
  const { email, full_name, role } = parsed.data;

  if (await findUserByEmail(session, email))
    return fail(CHECK_FIELDS, { email: TEAM_MESSAGES.emailTaken });

  const invited = await inviteUser(session, email);
  if ("error" in invited) return fail(TEAM_MESSAGES.failed);

  // A função e o nome gravam-se com a sessão do administrador: o RLS e o
  // trigger da base de dados aplicam-se, e o histórico fica com o nome dele.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ role, full_name })
    .eq("id", invited.id)
    .select("id");
  if (error || !data?.length) {
    await deleteInvitedUser(session, invited.id);
    return fail(profileErrorMessage(error));
  }

  redirect(`${TEAM_PATH}?convidado=${encodeURIComponent(email)}`);
}

/** Estado das ações de cada pessoa: só há estado em caso de erro (o sucesso volta à lista). */
export type MemberActionState = DeleteState;

/** Avisos depois de uma ação bem sucedida (`?aviso=`), traduzidos na página. */
export type TeamNotice = "funcao" | "desativada" | "reativada" | "reenviado" | "cancelado";

const fail = (message: string): MemberActionState => ({ status: "error", message });

/**
 * Verificação comum: administrador, identificador válido e nunca a própria
 * conta (a base de dados também o recusa, mas o servidor responde antes).
 */
async function memberGuard(
  fd: FormData,
): Promise<
  { ok: true; session: StaffSession; id: string } | { ok: false; state: MemberActionState }
> {
  const guard = await actionGuard("admin");
  if (!guard.ok) return { ok: false, state: fail(guard.message) };
  const id = readUuid(fd);
  if (!id) return { ok: false, state: fail(TEAM_MESSAGES.failed) };
  if (id === guard.session.id) return { ok: false, state: fail(TEAM_MESSAGES.self) };
  return { ok: true, session: guard.session, id };
}

async function updateProfile(id: string, patch: { role?: string; is_active?: boolean }) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").update(patch).eq("id", id).select("id");
  if (error || !data?.length) return profileErrorMessage(error);
  return null;
}

function done(notice: TeamNotice): never {
  redirect(`${TEAM_PATH}?aviso=${notice}`);
}

export async function changeRole(_: MemberActionState, fd: FormData): Promise<MemberActionState> {
  const check = await memberGuard(fd);
  if (!check.ok) return check.state;
  const role = fd.get("role");
  if (!isRole(role)) return fail(TEAM_MESSAGES.failed);
  const error = await updateProfile(check.id, { role });
  if (error) return fail(error);
  done("funcao");
}

export async function deactivateMember(
  _: MemberActionState,
  fd: FormData,
): Promise<MemberActionState> {
  const check = await memberGuard(fd);
  if (!check.ok) return check.state;
  const error = await updateProfile(check.id, { is_active: false });
  if (error) return fail(error);
  const warning = deactivationMessage(await setBanned(check.session, check.id, true));
  if (warning) return fail(warning);
  done("desativada");
}

export async function reactivateMember(
  _: MemberActionState,
  fd: FormData,
): Promise<MemberActionState> {
  const check = await memberGuard(fd);
  if (!check.ok) return check.state;
  if (!(await setBanned(check.session, check.id, false))) return fail(TEAM_MESSAGES.failed);
  const error = await updateProfile(check.id, { is_active: true });
  if (error) return fail(error);
  done("reativada");
}

export async function resendMemberInvite(
  _: MemberActionState,
  fd: FormData,
): Promise<MemberActionState> {
  const check = await memberGuard(fd);
  if (!check.ok) return check.state;
  if (!(await resendInvite(check.session, check.id))) return fail(TEAM_MESSAGES.failed);
  done("reenviado");
}

export async function cancelInvite(_: MemberActionState, fd: FormData): Promise<MemberActionState> {
  const check = await memberGuard(fd);
  if (!check.ok) return check.state;
  if (!(await deleteInvitedUser(check.session, check.id))) return fail(TEAM_MESSAGES.failed);
  done("cancelado");
}
