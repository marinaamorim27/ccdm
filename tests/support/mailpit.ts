/** Leitura dos emails de teste do Supabase local (Mailpit). */
const MAILPIT_URL = process.env.MAILPIT_URL ?? "http://127.0.0.1:64324";

type MailpitSummary = { ID: string; Subject: string };

export async function waitForEmail(to: string, subjectIncludes: string, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const response = await fetch(
      `${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`,
    );
    if (response.ok) {
      const { messages } = (await response.json()) as { messages: MailpitSummary[] };
      const match = messages.find((message) => message.Subject.includes(subjectIncludes));
      if (match) {
        const detail = await fetch(`${MAILPIT_URL}/api/v1/message/${match.ID}`);
        return (await detail.json()) as { Subject: string; HTML: string; Text: string };
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Nenhum email "${subjectIncludes}" para ${to}`);
}

/** Extrai a ligação /auth/confirm do email e aponta-a para o site em teste. */
export function confirmLink(html: string, baseURL: string): string {
  const match = html.match(/href="([^"]*\/auth\/confirm\?[^"]+)"/);
  if (!match) throw new Error("Ligação de confirmação não encontrada no email");
  const link = new URL(match[1].replace(/&amp;/g, "&"));
  return new URL(`${link.pathname}${link.search}`, baseURL).toString();
}

/** Quantos emails recebeu um endereço (para confirmar um reenvio). */
export async function countEmails(to: string): Promise<number> {
  const response = await fetch(
    `${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`,
  );
  if (!response.ok) return 0;
  const { messages } = (await response.json()) as { messages: MailpitSummary[] };
  return messages.length;
}
