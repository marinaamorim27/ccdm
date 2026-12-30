import "server-only";
import { z } from "@/lib/zod";

/**
 * Variáveis de ambiente exclusivas do servidor. Este módulo importa
 * `server-only`: se algum componente do browser o importar, o build falha.
 */
const serverEnvSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(20),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    const names = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
    // Nunca incluir os valores na mensagem de erro.
    throw new Error(`Configuração inválida das variáveis de ambiente do servidor: ${names}`);
  }
  return result.data;
}

let cachedServerEnv: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  cachedServerEnv ??= parseServerEnv({
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  });
  return cachedServerEnv;
}
