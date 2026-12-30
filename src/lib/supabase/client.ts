import { createBrowserClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/env";
import { sessionCookieOptions } from "@/lib/supabase/cookie-options";
import type { Database } from "@/lib/supabase/database.types";

/** Cliente Supabase para componentes do browser (usa apenas a chave pública). */
export function createClient() {
  const env = publicEnv();
  return createBrowserClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { cookieOptions: sessionCookieOptions(env.NEXT_PUBLIC_SITE_URL) },
  );
}
