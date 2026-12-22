import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

/** Cliente Supabase com a sessão do utilizador (sujeito ao RLS). */
export type Db = SupabaseClient<Database>;
