import { z } from "@/lib/zod";

/**
 * Variáveis de ambiente públicas (expostas ao browser).
 *
 * As variáveis NEXT_PUBLIC_* são substituídas no momento do build, por isso
 * têm de ser lidas de forma literal (process.env.NEXT_PUBLIC_X) e não por
 * acesso dinâmico.
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url({ protocol: /^https?$/ }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(20)
    .refine((value) => !isSecretKey(value), {
      message:
        "Foi colocada uma chave secreta numa variável pública. Use a chave publicável (anon/publishable).",
    }),
  NEXT_PUBLIC_SITE_URL: z.url({ protocol: /^https?$/ }).default("http://localhost:3000"),
  NEXT_PUBLIC_SITE_ENV: z.enum(["development", "preview", "production"]).default("development"),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/** Deteta chaves que nunca devem chegar ao browser. */
export function isSecretKey(value: string): boolean {
  if (value.startsWith("sb_secret_")) return true;
  // Chaves JWT antigas: a service_role tem `"role":"service_role"` no payload.
  const parts = value.split(".");
  if (parts.length === 3) {
    try {
      const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const payload = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")));
      return payload?.role === "service_role";
    } catch {
      return false;
    }
  }
  return false;
}

export function parsePublicEnv(source: Record<string, string | undefined>): PublicEnv {
  const result = publicEnvSchema.safeParse(source);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Configuração inválida das variáveis de ambiente públicas:\n${issues}`);
  }
  return result.data;
}

let cachedPublicEnv: PublicEnv | undefined;

export function publicEnv(): PublicEnv {
  cachedPublicEnv ??= parsePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SITE_ENV: process.env.NEXT_PUBLIC_SITE_ENV,
  });
  return cachedPublicEnv;
}
