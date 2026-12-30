import "server-only";

/**
 * Envio de emails do site (avisos à equipa). Com RESEND_API_KEY usa o Resend;
 * sem ela, em desenvolvimento, entrega no Mailpit do Supabase local; num site
 * publicado sem chave não envia nada. Nunca lança erros: quem chama decide o
 * que fazer com `false`.
 */

export type MailTransport =
  { kind: "resend"; apiKey: string } | { kind: "mailpit"; url: string } | { kind: "none" };

export type MailMessage = {
  from: string;
  to: string[];
  subject: string;
  text: string;
  html: string;
};

const LOCAL_MAILPIT = "http://127.0.0.1:64324";

export function chooseTransport(env: {
  RESEND_API_KEY?: string;
  MAILPIT_URL?: string;
  NEXT_PUBLIC_SITE_ENV?: string;
}): MailTransport {
  const apiKey = env.RESEND_API_KEY?.trim();
  if (apiKey) return { kind: "resend", apiKey };
  if ((env.NEXT_PUBLIC_SITE_ENV ?? "development") === "development") {
    return { kind: "mailpit", url: env.MAILPIT_URL?.trim() || LOCAL_MAILPIT };
  }
  return { kind: "none" };
}

function mailpitAddress(address: string) {
  const match = address.match(/^(.*)<([^>]+)>$/);
  return match ? { Name: match[1].trim(), Email: match[2].trim() } : { Email: address };
}

export async function sendMail(
  transport: MailTransport,
  message: MailMessage,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  if (message.to.length === 0) return true;
  if (transport.kind === "none") return false;
  try {
    const response =
      transport.kind === "resend"
        ? await fetchImpl("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${transport.apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(message),
            signal: AbortSignal.timeout(10_000),
          })
        : await fetchImpl(`${transport.url.replace(/\/+$/, "")}/api/v1/send`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              From: mailpitAddress(message.from),
              To: message.to.map((email) => ({ Email: email })),
              Subject: message.subject,
              Text: message.text,
              HTML: message.html,
            }),
            signal: AbortSignal.timeout(10_000),
          });
    return response.ok;
  } catch {
    return false;
  }
}
