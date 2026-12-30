import "server-only";
import { signFormToken } from "@/lib/contact/token";

/**
 * Configuração do formulário de contacto. Fora do desenvolvimento local
 * (pré-visualizações e produção) o segredo e a chave do Turnstile são
 * obrigatórios: sem eles o formulário recusa mensagens em vez de as aceitar
 * sem proteção.
 */
const DEV_SECRET = "apenas-para-desenvolvimento-local-nunca-em-producao";
export const DEFAULT_MIN_SECONDS = 3;

export type ContactConfig = {
  secret: string;
  turnstileSecret: string | null;
  minSeconds: number;
};

export class ContactConfigError extends Error {}

export function contactConfig(): ContactConfig {
  const deployed = (process.env.NEXT_PUBLIC_SITE_ENV ?? "development") !== "development";
  const secret = process.env.CONTACT_FORM_SECRET?.trim() || null;
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim() || null;

  if (deployed && (!secret || secret.length < 32)) {
    throw new ContactConfigError("CONTACT_FORM_SECRET em falta ou com menos de 32 caracteres.");
  }
  if (deployed && !turnstileSecret) {
    throw new ContactConfigError("TURNSTILE_SECRET_KEY em falta.");
  }

  // Só em desenvolvimento local os testes podem encurtar o tempo mínimo.
  const override = Number(process.env.CONTACT_MIN_SECONDS);
  const minSeconds =
    !deployed && Number.isFinite(override) && override >= 0 ? override : DEFAULT_MIN_SECONDS;

  return { secret: secret ?? DEV_SECRET, turnstileSecret, minSeconds };
}

/** Código de tempo para um formulário mostrado agora (ver token.ts). */
export function newStartToken(): string {
  return signFormToken(contactConfig().secret, Date.now());
}
