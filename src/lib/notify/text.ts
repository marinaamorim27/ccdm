import { SUBJECTS, type Subject } from "@/lib/contact/schema";

/**
 * Aviso à Direção de que chegou uma mensagem. Recebe só o id e o assunto, de
 * propósito: o nome, o email, o telefone e o texto de quem escreveu ficam no
 * painel e nunca seguem por email.
 */
export function newMessageEmail(input: { id: string; subject: Subject; siteUrl: string }) {
  const label = SUBJECTS[input.subject];
  const link = `${input.siteUrl.replace(/\/+$/, "")}/admin/mensagens/${input.id}`;
  const subject = `Nova mensagem no site: ${label}`;
  const text = [
    `Chegou uma mensagem nova pelo formulário de contacto do site (assunto: ${label}).`,
    "",
    `Para a ler, entre no painel: ${link}`,
  ].join("\n");
  const html = `<p>Chegou uma mensagem nova pelo formulário de contacto do site (assunto: ${label}).</p>
<p><a href="${link}">Ler a mensagem no painel</a></p>`;
  return { subject, text, html };
}
