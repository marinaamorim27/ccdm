import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "@/lib/env";
import { sessionCookieOptions } from "@/lib/supabase/cookie-options";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Renova a sessão Supabase (cookies) e devolve as claims validadas do
 * utilizador, ou `null` quando não há sessão válida.
 *
 * Isto é apenas uma verificação otimista para redirecionar cedo: a
 * autorização real é sempre repetida no servidor (Server Components /
 * Server Actions) e na base de dados (RLS).
 */
export async function updateSession(request: NextRequest) {
  const env = publicEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: sessionCookieOptions(env.NEXT_PUBLIC_SITE_URL),
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // Não colocar código entre a criação do cliente e getClaims(): é aqui que
  // a sessão é validada e, se necessário, renovada.
  const { data } = await supabase.auth.getClaims();

  return { response, claims: data?.claims ?? null };
}
