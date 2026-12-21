export const ADMIN_HOME = "/admin";
export const LOGIN_PATH = "/admin/entrar";

/** Rotas de /admin acessíveis sem sessão. */
export const PUBLIC_ADMIN_PATHS = ["/admin/entrar", "/admin/recuperar"] as const;

export function isPublicAdminPath(pathname: string): boolean {
  return PUBLIC_ADMIN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * Valida o destino depois de entrar (`?next=`). Só aceita caminhos internos
 * da área de administração, para evitar redirecionamentos abertos
 * (ex.: `//site-malicioso.pt` ou `https://…`).
 */
export function safeAdminRedirect(next: string | null | undefined): string {
  if (!next) return ADMIN_HOME;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return ADMIN_HOME;
  // Caracteres de controlo podem ser usados para enganar o parser de URLs.
  for (const char of next) {
    const code = char.charCodeAt(0);
    if (code < 0x20 || code === 0x7f) return ADMIN_HOME;
  }

  let url: URL;
  try {
    url = new URL(next, "http://ccdm.invalid");
  } catch {
    return ADMIN_HOME;
  }
  if (url.origin !== "http://ccdm.invalid") return ADMIN_HOME;
  if (url.pathname !== ADMIN_HOME && !url.pathname.startsWith(`${ADMIN_HOME}/`)) return ADMIN_HOME;
  if (isPublicAdminPath(url.pathname)) return ADMIN_HOME;

  return `${url.pathname}${url.search}`;
}
