import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";
import { serverEnv } from "@/lib/env.server";

/**
 * Cliente com a chave secreta: IGNORA o RLS.
 *
 * Uso restrito a operações que não podem ser feitas com a sessão do
 * utilizador e que já foram autorizadas no servidor:
 *   - convidar utilizadores (só administradores);
 *   - gravar mensagens do formulário público depois da verificação anti-spam.
 *
 * Nunca usar para ler conteúdos do site público.
 */
export function createAdminClient() {
  return createClient<Database>(
    publicEnv().NEXT_PUBLIC_SUPABASE_URL,
    serverEnv().SUPABASE_SECRET_KEY,
    {
      auth: { autoRefreshToken: false, persistSession: false },
    },
  );
}
