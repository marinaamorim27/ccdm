"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/admin/confirm-delete";
import { DELETE_DENIED } from "@/lib/admin/content-form";
import { isUuid, readUuid } from "@/lib/admin/fields";
import { actionGuard } from "@/lib/admin/guard";
import { SAVE_FAILED } from "@/lib/admin/messages";
import { isMessageStatus, messageStatusPatch } from "@/lib/admin/messages/rules";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/**
 * Marca uma mensagem "Nova" como "Lida". Chamada pelo browser depois de a
 * mensagem aparecer no ecrã, nunca durante a renderização (um pedido
 * antecipado da página não pode contar como leitura).
 */
export async function markMessageRead(id: string): Promise<void> {
  const guard = await actionGuard("direcao");
  if (!guard.ok || !isUuid(id)) return;
  const supabase = await createClient();
  await supabase
    .from("contact_messages")
    .update({ status: "lido" })
    .eq("id", id)
    .eq("status", "novo");
}

/** "Marcar como respondida", "Arquivar" e "Marcar como nova". */
export async function setMessageStatus(fd: FormData): Promise<void> {
  const session = await requireStaff("direcao");
  const id = readUuid(fd);
  const status = fd.get("status");
  if (!id || !isMessageStatus(status)) return;
  const supabase = await createClient();
  await supabase
    .from("contact_messages")
    .update(messageStatusPatch(status, session.id, new Date()))
    .eq("id", id);
  // Ficar na mensagem voltaria a marcá-la como lida (MarkRead): volta à caixa.
  if (status === "novo") redirect("/admin/mensagens?nova=1");
  refresh();
}

export async function deleteMessage(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const guard = await actionGuard("direcao");
  if (!guard.ok) return { status: "error", message: guard.message };
  const id = readUuid(fd);
  if (!id) return { status: "error", message: SAVE_FAILED };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contact_messages")
    .delete()
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { status: "error", message: DELETE_DENIED };
  redirect("/admin/mensagens?eliminada=1");
}
