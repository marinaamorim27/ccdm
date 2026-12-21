/**
 * Cabeçalhos de segurança HTTP aplicados a todas as respostas.
 *
 * Nota sobre a CSP: usar nonces obrigaria a renderizar todas as páginas a
 * cada pedido, perdendo a cache do site público. Por isso a CSP permite
 * scripts inline do próprio Next.js ('unsafe-inline'), mas continua a
 * bloquear scripts de outras origens, objetos, iframes não autorizados e
 * envio de formulários para fora. O risco de XSS é tratado na origem: o
 * conteúdo do editor é guardado como JSON e convertido em HTML com uma lista
 * fechada de elementos permitidos (nunca HTML livre).
 */

export type SecurityHeadersOptions = {
  supabaseUrl?: string;
  isDev: boolean;
};

const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";

export function buildContentSecurityPolicy({ supabaseUrl, isDev }: SecurityHeadersOptions): string {
  const supabase = supabaseUrl ? new URL(supabaseUrl).origin : undefined;
  const supabaseWs = supabase?.replace(/^http/, "ws");

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      TURNSTILE_ORIGIN,
      ...(isDev ? ["'unsafe-eval'"] : []),
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", ...(supabase ? [supabase] : [])],
    "font-src": ["'self'"],
    "connect-src": [
      "'self'",
      ...(supabase ? [supabase] : []),
      ...(supabaseWs ? [supabaseWs] : []),
      ...(isDev ? ["ws:"] : []),
    ],
    "frame-src": [TURNSTILE_ORIGIN],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };

  const policy = Object.entries(directives).map(([name, values]) => `${name} ${values.join(" ")}`);
  if (!isDev) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}

export function buildSecurityHeaders(options: SecurityHeadersOptions) {
  const headers = [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(options) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
    },
  ];
  if (!options.isDev) {
    // Sem includeSubDomains/preload até confirmarmos que nenhum subdomínio de
    // ccdm.pt depende de HTTP simples (ver Fase 8).
    headers.push({ key: "Strict-Transport-Security", value: "max-age=31536000" });
  }
  return headers;
}
