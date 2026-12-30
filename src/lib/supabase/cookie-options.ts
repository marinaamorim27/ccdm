/**
 * Opções das cookies da sessão do Supabase. Não podem ser httpOnly: o browser
 * usa a sessão para os carregamentos de fotografias e para a entrada. Por isso
 * reforça-se o resto: só por https no site publicado, e "lax" para não seguirem
 * pedidos de outros sites que alterem dados.
 */
export function sessionCookieOptions(siteUrl: string | undefined) {
  return {
    path: "/",
    sameSite: "lax" as const,
    secure: Boolean(siteUrl?.startsWith("https://")),
  };
}
