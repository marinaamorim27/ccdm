import { describe, expect, it, vi } from "vitest";
import { chooseTransport, sendMail } from "@/lib/notify/mail";
import { pickRecipients } from "@/lib/notify/recipients";
import { newMessageEmail } from "@/lib/notify/text";

const ID = "6f1c2b8e-1111-4a4a-9b9b-123456789abc";

describe("newMessageEmail", () => {
  const email = newMessageEmail({ id: ID, subject: "socio", siteUrl: "https://ccdm.pt" });

  it("diz o assunto e leva ao painel", () => {
    expect(email.subject).toBe("Nova mensagem no site: Ser sócio");
    expect(email.text).toContain(`https://ccdm.pt/admin/mensagens/${ID}`);
    expect(email.html).toContain(`href="https://ccdm.pt/admin/mensagens/${ID}"`);
  });

  it("não leva dados de quem escreveu: não há onde os pôr nem endereços no texto", () => {
    // A função só recebe o id e o assunto; o texto não tem nenhum email.
    expect(email.text).not.toMatch(/@/);
    expect(email.html).not.toMatch(/@/);
  });
});

describe("chooseTransport", () => {
  it("com chave do Resend, usa o Resend", () => {
    expect(chooseTransport({ RESEND_API_KEY: "re_x", NEXT_PUBLIC_SITE_ENV: "production" })).toEqual(
      {
        kind: "resend",
        apiKey: "re_x",
      },
    );
  });

  it("sem chave, em desenvolvimento, usa o Mailpit local", () => {
    expect(
      chooseTransport({ NEXT_PUBLIC_SITE_ENV: "development", MAILPIT_URL: "http://m:1" }),
    ).toEqual({
      kind: "mailpit",
      url: "http://m:1",
    });
    expect(chooseTransport({})).toMatchObject({ kind: "mailpit" });
  });

  it("sem chave, num site publicado, não envia", () => {
    expect(chooseTransport({ NEXT_PUBLIC_SITE_ENV: "production" })).toEqual({ kind: "none" });
    expect(chooseTransport({ NEXT_PUBLIC_SITE_ENV: "preview" })).toEqual({ kind: "none" });
  });
});

const message = {
  from: "CCDM <nao-responder@ccdm.pt>",
  to: ["direcao@exemplo.pt"],
  subject: "Assunto",
  text: "Texto",
  html: "<p>Texto</p>",
};

describe("sendMail", () => {
  it("Resend: POST com a chave no cabeçalho", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    expect(await sendMail({ kind: "resend", apiKey: "re_x" }, message, fetchImpl)).toBe(true);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_x");
    expect(JSON.parse(init.body as string)).toMatchObject({
      to: ["direcao@exemplo.pt"],
      subject: "Assunto",
    });
  });

  it("Mailpit: usa a API de envio local", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    expect(await sendMail({ kind: "mailpit", url: "http://m:1" }, message, fetchImpl)).toBe(true);
    expect((fetchImpl.mock.calls[0] as unknown as [string])[0]).toBe("http://m:1/api/v1/send");
  });

  it("uma falha de rede não lança erro: devolve false", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("sem rede");
    });
    expect(await sendMail({ kind: "resend", apiKey: "re_x" }, message, fetchImpl)).toBe(false);
  });

  it("uma resposta de erro devolve false", async () => {
    const fetchImpl = vi.fn(async () => new Response("recusado", { status: 500 }));
    expect(await sendMail({ kind: "resend", apiKey: "re_x" }, message, fetchImpl)).toBe(false);
  });

  it("sem destinatários não chama ninguém", async () => {
    const fetchImpl = vi.fn();
    expect(
      await sendMail({ kind: "resend", apiKey: "re_x" }, { ...message, to: [] }, fetchImpl),
    ).toBe(true);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("sem transporte não chama ninguém e devolve false", async () => {
    const fetchImpl = vi.fn();
    expect(await sendMail({ kind: "none" }, message, fetchImpl)).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("pickRecipients", () => {
  const signed = "2026-12-01T00:00:00Z";
  const profiles = [
    { id: "a", role: "admin", is_active: true },
    { id: "d", role: "direcao", is_active: true },
    { id: "e", role: "editor", is_active: true },
    { id: "x", role: "direcao", is_active: false },
    { id: "b", role: "direcao", is_active: true },
    { id: "c", role: "direcao", is_active: true },
  ];
  const users = [
    { id: "a", email: "Admin@Exemplo.pt", last_sign_in_at: signed },
    { id: "d", email: "direcao@exemplo.pt", last_sign_in_at: signed },
    { id: "e", email: "editor@exemplo.pt", last_sign_in_at: signed },
    { id: "x", email: "desativada@exemplo.pt", last_sign_in_at: signed },
    {
      id: "b",
      email: "bloqueada@exemplo.pt",
      last_sign_in_at: signed,
      banned_until: "2999-01-01T00:00:00Z",
    },
    { id: "c", email: "convidada@exemplo.pt", last_sign_in_at: null },
  ];

  it("só Direção e administradores ativos, que já entraram e não estão bloqueados", () => {
    expect(pickRecipients(profiles, users)).toEqual(["admin@exemplo.pt", "direcao@exemplo.pt"]);
  });

  it("sem ninguém elegível, lista vazia", () => {
    expect(pickRecipients([], users)).toEqual([]);
  });
});
