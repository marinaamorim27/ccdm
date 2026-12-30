import "server-only";
import type { Db } from "@/lib/admin/media/types";
import { MESSAGES_PER_PAGE, type MessageStatus } from "@/lib/admin/messages/rules";
import type { Subject } from "@/lib/contact/schema";

export type MessageRow = {
  id: string;
  name: string;
  subject: Subject;
  message: string;
  status: MessageStatus;
  createdAt: string;
};

/** Caixa de entrada, as mais recentes primeiro. Sem estado: todas exceto arquivadas. */
export async function listMessages(
  supabase: Db,
  { status, subject, page }: { status: MessageStatus | ""; subject: Subject | ""; page: number },
): Promise<{ items: MessageRow[]; totalPages: number }> {
  let query = supabase
    .from("contact_messages")
    .select("id, name, subject, message, status, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id")
    .range((page - 1) * MESSAGES_PER_PAGE, page * MESSAGES_PER_PAGE - 1);
  query = status ? query.eq("status", status) : query.neq("status", "arquivado");
  if (subject) query = query.eq("subject", subject);
  const { data, count, error } = await query;
  if (error) {
    if (error.code === "PGRST103") return { items: [], totalPages: 1 };
    throw new Error("Não foi possível ler as mensagens.");
  }
  return {
    items: (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      subject: row.subject,
      message: row.message,
      status: row.status,
      createdAt: row.created_at,
    })),
    totalPages: Math.max(1, Math.ceil((count ?? 0) / MESSAGES_PER_PAGE)),
  };
}

export type MessageDetail = MessageRow & {
  email: string;
  phone: string | null;
  consentAt: string;
  handledAt: string | null;
  handledBy: string | null;
};

export async function getMessage(supabase: Db, id: string): Promise<MessageDetail | null> {
  const { data, error } = await supabase
    .from("contact_messages")
    .select(
      "id, name, email, phone, subject, message, status, consent_at, created_at, handled_at, handler:profiles!contact_messages_handled_by_fkey(full_name)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Não foi possível ler a mensagem.");
  if (!data) return null;
  return {
    id: data.id,
    name: data.name,
    email: data.email,
    phone: data.phone,
    subject: data.subject,
    message: data.message,
    status: data.status,
    createdAt: data.created_at,
    consentAt: data.consent_at,
    handledAt: data.handled_at,
    handledBy: data.handler?.full_name || null,
  };
}

/** Quantas mensagens ainda não foram abertas (para o início do painel). */
export async function countNewMessages(supabase: Db): Promise<number> {
  const { count, error } = await supabase
    .from("contact_messages")
    .select("id", { count: "exact", head: true })
    .eq("status", "novo");
  if (error) return 0;
  return count ?? 0;
}
