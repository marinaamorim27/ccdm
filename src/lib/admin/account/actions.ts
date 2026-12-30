"use server";

import { refresh } from "next/cache";
import { CHECK_FIELDS, type EntityFormState } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import { NAME_FIELDS, parseNameForm, TEAM_MESSAGES } from "@/lib/admin/team/rules";
import { createClient } from "@/lib/supabase/server";

export type NameFormState = EntityFormState<Record<(typeof NAME_FIELDS)[number], string>>;
export type PasswordLinkState =
  { status: "idle" } | { status: "sent"; message: string } | { status: "error"; message: string };

/** Cada pessoa muda o próprio nome, com a sua sessão (RLS: só o próprio perfil). */
export async function saveOwnName(_: NameFormState, fd: FormData): Promise<NameFormState> {
  const parsed = parseNameForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): NameFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });
  const guard = await actionGuard("editor");
  if (!guard.ok) return fail(guard.message);
  if (!parsed.ok) return fail(CHECK_FIELDS, parsed.fieldErrors);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.full_name })
    .eq("id", guard.session.id)
    .select("id");
  if (error || !data?.length) return fail(TEAM_MESSAGES.failed);

  refresh();
  return { status: "saved", message: TEAM_MESSAGES.nameSaved, values };
}

/**
 * Envia para o próprio email a ligação de recuperação (o mesmo fluxo de
 * "Esqueceu-se da palavra-passe?"). Mudar a palavra-passe diretamente exigiria
 * nova autenticação, porque `secure_password_change` está ativo.
 */
export async function sendPasswordLink(_: PasswordLinkState): Promise<PasswordLinkState> {
  const guard = await actionGuard("editor");
  if (!guard.ok) return { status: "error", message: guard.message };
  const email = guard.session.email;
  if (!email) return { status: "error", message: TEAM_MESSAGES.failed };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) return { status: "error", message: TEAM_MESSAGES.failed };
  return { status: "sent", message: TEAM_MESSAGES.passwordLink(email) };
}
