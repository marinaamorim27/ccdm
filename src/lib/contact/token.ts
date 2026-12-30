import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Código de tempo do formulário: o servidor assina o instante em que o
 * formulário foi mostrado. Ao enviar, confirma-se que a assinatura é sua e
 * que passou o tempo mínimo que uma pessoa demora a escrever (os robôs
 * enviam logo). Não é um segredo para o visitante; só não pode ser forjado.
 */
const MAX_AGE_MS = 24 * 3_600_000;

function mac(secret: string, label: string, value: string): string {
  return createHmac("sha256", secret).update(`${label}:${value}`).digest("base64url");
}

export function signFormToken(secret: string, nowMs: number): string {
  const ts = String(Math.floor(nowMs));
  return `${ts}.${mac(secret, "formulario", ts)}`;
}

export type TokenCheck = "ok" | "too-fast" | "expired" | "invalid";

export function checkFormToken(
  secret: string,
  token: unknown,
  nowMs: number,
  minSeconds: number,
): TokenCheck {
  if (typeof token !== "string") return "invalid";
  const match = /^(\d{1,15})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!match) return "invalid";
  const expected = Buffer.from(mac(secret, "formulario", match[1]));
  const given = Buffer.from(match[2]);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return "invalid";
  const elapsed = nowMs - Number(match[1]);
  if (elapsed < 0) return "invalid";
  if (elapsed > MAX_AGE_MS) return "expired";
  if (elapsed < minSeconds * 1000) return "too-fast";
  return "ok";
}

/** Hash do IP para limitar envios sem guardar o IP em claro. */
export function hashIp(secret: string, ip: string): string {
  return mac(secret, "ip", ip);
}
