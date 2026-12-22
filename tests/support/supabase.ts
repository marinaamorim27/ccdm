import { createClient, type Session } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Utilitários de teste contra o Supabase LOCAL. Usam a chave secreta do
 * .env.local (chaves de demonstração da CLI, nunca as de produção).
 */
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variável ${name} em falta para os testes (ver .env.example).`);
  return value;
}

export function supabaseUrl() {
  const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  const { hostname } = new URL(url);
  if (hostname !== "127.0.0.1" && hostname !== "localhost") {
    throw new Error("Os testes só podem correr contra o Supabase local.");
  }
  return url;
}

export function adminClient() {
  return createClient(supabaseUrl(), requireEnv("SUPABASE_SECRET_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export type TestRole = "editor" | "direcao" | "admin";

export async function createTestUser(
  email: string,
  password: string,
  options: { role?: TestRole; active?: boolean } = {},
) {
  const admin = adminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: options.role ? { role: options.role } : undefined,
  });
  if (error) throw error;
  // O Auth cria o utilizador antes de gravar o app_metadata, por isso o perfil
  // nasce sempre como editor. A função e o estado são definidos no perfil com a
  // chave secreta, tal como fará o convite do painel.
  if (options.role || options.active === false) {
    const { error: updateError } = await admin
      .from("profiles")
      .update({
        ...(options.role ? { role: options.role } : {}),
        ...(options.active === false ? { is_active: false } : {}),
      })
      .eq("id", data.user.id);
    if (updateError) throw updateError;
  }
  return data.user;
}

export async function deleteTestUser(id: string) {
  await adminClient().auth.admin.deleteUser(id);
}

export async function signIn(email: string, password: string): Promise<Session> {
  const client = createClient(supabaseUrl(), requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw error ?? new Error("Sem sessão");
  return data.session;
}

/** Cookies no formato do @supabase/ssr (`base64-…`, dividido em partes se necessário). */
export function sessionCookies(session: Session) {
  const ref = new URL(supabaseUrl()).hostname.split(".")[0];
  const name = `sb-${ref}-auth-token`;
  const value = `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`;
  const chunkSize = 3180;
  if (value.length <= chunkSize) return [{ name, value }];
  const chunks = [];
  for (let i = 0; i * chunkSize < value.length; i++) {
    chunks.push({ name: `${name}.${i}`, value: value.slice(i * chunkSize, (i + 1) * chunkSize) });
  }
  return chunks;
}

/** Cliente com a sessão de um utilizador (sujeito ao RLS), como no servidor do painel. */
export async function userClient(email: string, password: string) {
  const session = await signIn(email, password);
  return createClient<Database>(supabaseUrl(), requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${session.access_token}` } },
  });
}
