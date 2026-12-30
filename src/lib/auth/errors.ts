/**
 * Mensagens de erro da autenticação em português. Nunca revelam se um email
 * existe (evita a enumeração de contas).
 */
const MESSAGES: Record<string, string> = {
  invalid_credentials: "Email ou palavra-passe incorretos.",
  email_not_confirmed: "Email ou palavra-passe incorretos.",
  // O Auth responde "user_banned" mesmo com a palavra-passe errada: dizer que a
  // conta está suspensa revelaria que o email existe.
  user_banned: "Email ou palavra-passe incorretos.",
  over_request_rate_limit: "Demasiadas tentativas. Aguarde alguns minutos e tente de novo.",
  over_email_send_rate_limit: "Demasiados pedidos. Aguarde alguns minutos e tente de novo.",
  weak_password:
    "A palavra-passe é demasiado fraca. Use pelo menos 10 caracteres, com letras e números.",
  same_password: "A nova palavra-passe tem de ser diferente da anterior.",
  reauthentication_needed: "Por segurança, entre novamente antes de alterar a palavra-passe.",
  session_not_found: "A sessão expirou. Entre novamente.",
  otp_expired: "A ligação expirou ou já foi usada. Peça uma nova.",
  mfa_verification_failed: "Código incorreto. Confirme o código na aplicação e tente de novo.",
  mfa_challenge_expired: "O código expirou. Tente de novo com o código atual.",
  mfa_factor_not_found: "A verificação em dois passos não está configurada.",
};

export const GENERIC_AUTH_ERROR = "Não foi possível concluir o pedido. Tente de novo.";

export function authErrorMessage(error: { code?: string | null } | null | undefined): string {
  if (!error) return GENERIC_AUTH_ERROR;
  return (error.code && MESSAGES[error.code]) || GENERIC_AUTH_ERROR;
}

/** Regras de palavra-passe (iguais às do Supabase: supabase/config.jsonc). */
export function validateNewPassword(password: string, confirmation: string): string | null {
  if (password.length < 10) return "A palavra-passe tem de ter pelo menos 10 caracteres.";
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password))
    return "A palavra-passe tem de ter letras e números.";
  if (password.length > 72) return "A palavra-passe não pode ter mais de 72 caracteres.";
  if (password !== confirmation) return "As palavras-passe não coincidem.";
  return null;
}
