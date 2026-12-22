import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Cliente para as leituras públicas do site: chave publicável, sem sessão e
 * sem cookies. Vê exatamente o que o RLS mostra a um visitante, e pode ser
 * usado dentro de funções com 'use cache' (não depende do pedido).
 */
export function createPublicClient() {
  const env = publicEnv();
  return createSupabaseClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
}
