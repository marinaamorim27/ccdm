"use server";

import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { refreshTags } from "@/lib/admin/cache";
import { parseContactForm, type ContactValues } from "@/lib/admin/contacts/schema";
import { DELETE_DENIED } from "@/lib/admin/content-form";
import { CHECK_FIELDS, readUuid, type EntityFormState } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import { SAVE_FAILED } from "@/lib/admin/messages";
import { parseDirection } from "@/lib/admin/order";
import { moveRow } from "@/lib/admin/order-db";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type ContactFormState = EntityFormState<ContactValues>;

const CONTACTS_PATH = "/admin/contactos";

/** Cria (no fim da lista) ou altera um contacto. Só a Direção. */
export async function saveContact(_: ContactFormState, fd: FormData): Promise<ContactFormState> {
  const parsed = parseContactForm(fd);
  const { values } = parsed;
  const fail = (message: string, fieldErrors: Record<string, string> = {}): ContactFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });

  const guard = await actionGuard("direcao");
  if (!guard.ok) return fail(guard.message);
  if (!parsed.ok) return fail(CHECK_FIELDS, parsed.fieldErrors);
  const id = readUuid(fd);
  if (fd.get("id") && !id) return fail(SAVE_FAILED);

  const supabase = await createClient();
  let result;
  if (id) {
    result = await supabase
      .from("contact_information")
      .update(parsed.data)
      .eq("id", id)
      .select("id")
      .maybeSingle();
  } else {
    const { data: last } = await supabase
      .from("contact_information")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    result = await supabase
      .from("contact_information")
      .insert({ ...parsed.data, sort_order: (last?.sort_order ?? 0) + 10 })
      .select("id")
      .single();
  }
  if (result.error || !result.data) return fail(SAVE_FAILED);

  refreshTags("contacts");
  if (!id) redirect(`${CONTACTS_PATH}?guardado=1`);
  return { status: "saved", message: "Contacto guardado.", values };
}

export async function deleteContact(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("direcao");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readUuid(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contact_information")
    .delete()
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { status: "error", message: DELETE_DENIED };
  refreshTags("contacts");
  redirect(`${CONTACTS_PATH}?eliminado=1`);
}

/** "Subir" e "Descer" na lista de contactos. */
export async function moveContact(fd: FormData): Promise<void> {
  await requireStaff("direcao");
  const id = readUuid(fd);
  const direction = parseDirection(fd.get("direction"));
  if (id && direction) {
    const supabase = await createClient();
    await moveRow(supabase, "contact_information", null, id, direction);
    refreshTags("contacts");
  }
  redirect(CONTACTS_PATH);
}
