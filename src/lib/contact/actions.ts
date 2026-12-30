"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { contactConfig, ContactConfigError } from "@/lib/contact/config";
import { parseContactForm } from "@/lib/contact/schema";
import type { ContactFormState, ContactFormValues } from "@/lib/contact/state";
import { checkFormToken, hashIp } from "@/lib/contact/token";
import { verifyTurnstile } from "@/lib/contact/turnstile";
import { notifyNewMessage } from "@/lib/notify/new-message";
import { createAdminClient } from "@/lib/supabase/admin";

const MAX_PER_HOUR = 3;
const FIELDS = ["name", "email", "phone", "subject", "message", "consent", "website"] as const;

function str(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  return typeof value === "string" ? value : undefined;
}

/** IP do visitante, tal como o alojamento o indica (nunca é guardado em claro). */
function clientIp(list: Headers): string | null {
  const real = list.get("x-real-ip")?.trim();
  if (real) return real;
  const forwarded = list.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || null;
}

/**
 * Recebe uma mensagem do formulário público. Por ordem: código de tempo,
 * validação dos campos, campo armadilha, Turnstile, limite por IP e só então
 * a gravação (com o cliente admin, porque os visitantes não têm permissão de
 * escrita na tabela). Todas as verificações são feitas aqui, no servidor.
 */
export async function sendContactMessage(
  _previous: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const values: ContactFormValues = {
    name: (str(formData, "name") ?? "").slice(0, 200),
    email: (str(formData, "email") ?? "").slice(0, 300),
    phone: (str(formData, "phone") ?? "").slice(0, 50),
    subject: (str(formData, "subject") ?? "geral").slice(0, 20),
    message: (str(formData, "message") ?? "").slice(0, 6000),
  };
  const fail = (
    message: string,
    fieldErrors: Extract<ContactFormState, { status: "error" }>["fieldErrors"] = {},
  ): ContactFormState => ({ status: "error", message, fieldErrors, values });

  let config;
  try {
    config = contactConfig();
  } catch (error) {
    if (error instanceof ContactConfigError) {
      console.error(`Formulário de contacto desativado: ${error.message}`);
      return fail("De momento não é possível enviar mensagens. Contacte-nos por email.");
    }
    throw error;
  }

  const token = checkFormToken(
    config.secret,
    str(formData, "inicio"),
    Date.now(),
    config.minSeconds,
  );
  if (token === "invalid" || token === "expired") {
    return fail("O formulário expirou. Recarregue a página e volte a enviar.");
  }
  if (token === "too-fast") {
    return fail("Aguarde uns segundos e volte a enviar.");
  }

  const input: Record<string, unknown> = {};
  for (const field of FIELDS) input[field] = str(formData, field);
  const parsed = parseContactForm(input);
  if (!parsed.success) {
    return fail("Reveja os campos assinalados.", parsed.fieldErrors);
  }
  // Robô: responde como se tivesse corrido bem, sem gravar nada.
  if (parsed.data.trap) return { status: "sent" };

  const requestHeaders = await headers();
  const ip = clientIp(requestHeaders);

  if (config.turnstileSecret) {
    const human = await verifyTurnstile(
      config.turnstileSecret,
      str(formData, "cf-turnstile-response"),
      ip,
    );
    if (!human) return fail("Não foi possível confirmar que é uma pessoa. Tente de novo.");
  }

  const ipHash = hashIp(config.secret, ip ?? "desconhecido");
  const admin = createAdminClient();
  const since = new Date(Date.now() - 3_600_000).toISOString();
  const { count, error: countError } = await admin
    .from("contact_messages")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", since);
  if (countError) {
    console.error("Formulário de contacto: falha ao verificar o limite.", countError.message);
    return fail("Não foi possível enviar a mensagem. Tente mais tarde.");
  }
  if ((count ?? 0) >= MAX_PER_HOUR) {
    return fail(
      "Já recebemos várias mensagens a partir desta ligação na última hora. Tente mais tarde ou contacte-nos por email.",
    );
  }

  const { data: saved, error } = await admin
    .from("contact_messages")
    .insert({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      subject: parsed.data.subject,
      message: parsed.data.message,
      consent_at: new Date().toISOString(),
      ip_hash: ipHash,
      user_agent: requestHeaders.get("user-agent")?.slice(0, 300) ?? null,
    })
    .select("id")
    .single();
  if (error) {
    console.error("Formulário de contacto: falha ao gravar.", error.message);
    return fail("Não foi possível enviar a mensagem. Tente mais tarde.");
  }
  // O aviso à Direção segue depois da resposta: o visitante não espera por ele
  // e uma falha no email não afeta a mensagem, que já está gravada.
  const subject = parsed.data.subject;
  after(() => notifyNewMessage(saved.id, subject));
  return { status: "sent" };
}
