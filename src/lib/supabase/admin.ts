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
 *   - convites e gestão de contas por administradores (listar a equipa,
 *     convidar, reenviar e cancelar convites, bloquear o acesso de contas
 *     desativadas), só através de src/lib/admin/team/auth-admin.ts;
 *   - gravar mensagens do formulário público depois da verificação anti-spam
 *     e saber a quem enviar o aviso (src/lib/notify/new-message.ts).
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
