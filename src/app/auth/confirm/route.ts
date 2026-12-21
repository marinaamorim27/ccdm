import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_PATH, safeAdminRedirect } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

/** Tipos de ligação aceites nos emails (convite e recuperação). */
const ALLOWED_TYPES = new Set<EmailOtpType>(["invite", "recovery"]);

/**
 * Destino das ligações enviadas por email. Valida o token de uso único e cria
 * a sessão, depois envia a pessoa para definir a palavra-passe.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeAdminRedirect(searchParams.get("next"));

  if (tokenHash && type && ALLOWED_TYPES.has(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      return NextResponse.redirect(new URL(next, request.url));
    }
  }

  const failure = new URL(LOGIN_PATH, request.url);
  failure.searchParams.set("erro", "ligacao-invalida");
  return NextResponse.redirect(failure);
}
