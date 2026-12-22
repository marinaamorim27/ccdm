import "server-only";
import type { Subject } from "@/lib/contact/schema";
import { siteUrl } from "@/lib/seo/site-url";
import { createAdminClient } from "@/lib/supabase/admin";
import { chooseTransport, sendMail } from "@/lib/notify/mail";
import { NOTIFY_ROLES, pickRecipients } from "@/lib/notify/recipients";
import { newMessageEmail } from "@/lib/notify/text";

/** Remetente por omissão, só para desenvolvimento (em produção vem de NOTIFY_FROM). */
const DEV_FROM = "CCDM <nao-responder@ccdm.pt>";

/**
 * Avisa a Direção de que chegou uma mensagem. Corre depois da resposta ao
 * visitante; uma falha fica registada no servidor e a mensagem continua no
 * painel. Usa o cliente admin (faz parte do fluxo do formulário público) só
 * para ler quem recebe.
 */
export async function notifyNewMessage(id: string, subject: Subject): Promise<void> {
  try {
    const transport = chooseTransport({
      RESEND_API_KEY: process.env.RESEND_API_KEY,
      MAILPIT_URL: process.env.MAILPIT_URL,
      NEXT_PUBLIC_SITE_ENV: process.env.NEXT_PUBLIC_SITE_ENV,
    });
    const from = process.env.NOTIFY_FROM?.trim() || (transport.kind === "mailpit" ? DEV_FROM : "");
    if (transport.kind === "none" || !from) {
      console.error(
        "Aviso de mensagem nova: envio de email não configurado (RESEND_API_KEY/NOTIFY_FROM).",
      );
      return;
    }
    const admin = createAdminClient();
    const { data: profiles, error } = await admin
      .from("profiles")
      .select("id, role, is_active")
      .eq("is_active", true)
      .in("role", [...NOTIFY_ROLES]);
    if (error) throw error;
    if (!profiles?.length) return;

    const users = [];
    for (let page = 1; ; page++) {
      const { data, error: listError } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      if (listError) throw listError;
      users.push(...data.users);
      if (data.users.length < 200) break;
    }
    const to = pickRecipients(profiles, users);
    if (to.length === 0) return;

    const email = newMessageEmail({ id, subject, siteUrl: siteUrl() });
    const sent = await sendMail(transport, { from, to, ...email });
    if (!sent) console.error("Aviso de mensagem nova: o envio do email falhou.");
  } catch (error) {
    console.error(
      "Aviso de mensagem nova: não foi possível preparar o envio.",
      error instanceof Error ? error.message : error,
    );
  }
}
