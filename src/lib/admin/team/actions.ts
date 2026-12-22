"use server";

import { redirect } from "next/navigation";
import { CHECK_FIELDS, type EntityFormState } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import { deleteInvitedUser, findUserByEmail, inviteUser } from "@/lib/admin/team/auth-admin";
import {
  INVITE_FIELDS,
  parseInviteForm,
  profileErrorMessage,
  TEAM_MESSAGES,
} from "@/lib/admin/team/rules";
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
