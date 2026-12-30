import "server-only";
import { timingSafeEqual } from "node:crypto";

/** Tamanho mínimo do CRON_SECRET (igual ao do CONTACT_FORM_SECRET). */
const MIN_SECRET_LENGTH = 32;

/**
 * O pedido diário da Vercel traz `Authorization: Bearer <CRON_SECRET>`.
 * Comparação em tempo constante; sem segredo válido no servidor, recusa tudo.
 */
export function isCronAuthorized(header: string | null, secret: string | undefined): boolean {
  if (!secret || secret.length < MIN_SECRET_LENGTH || !header?.startsWith("Bearer ")) return false;
  const given = Buffer.from(header.slice("Bearer ".length));
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
