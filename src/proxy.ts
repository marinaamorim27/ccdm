import { NextResponse, type NextRequest } from "next/server";
import { isPublicAdminPath, LOGIN_PATH } from "@/lib/auth/redirect";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Corre apenas na área de administração e nas rotas de autenticação.
 * As páginas públicas não leem a sessão, para poderem ficar em cache.
 */
export async function proxy(request: NextRequest) {
  const { response, claims } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  // Uma Server Action responde ela própria à falta de sessão (actionGuard), para o
  // formulário manter o que foi escrito; um redirecionamento aqui perdia-o.
  const isServerAction = request.method === "POST" && request.headers.has("next-action");

  if (pathname.startsWith("/admin") && !isPublicAdminPath(pathname) && !claims && !isServerAction) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = LOGIN_PATH;
    loginUrl.search = "";
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    const redirect = NextResponse.redirect(loginUrl);
    // Manter os cookies de sessão eventualmente atualizados/limpos.
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/auth/:path*"],
};
