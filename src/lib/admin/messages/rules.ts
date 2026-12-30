export type MessageStatus = "novo" | "lido" | "respondido" | "arquivado";

export const MESSAGE_STATUSES: readonly MessageStatus[] = [
  "novo",
  "lido",
  "respondido",
  "arquivado",
];

export const MESSAGE_STATUS_LABEL: Record<MessageStatus, string> = {
  novo: "Nova",
  lido: "Lida",
  respondido: "Respondida",
  arquivado: "Arquivada",
};

export const MESSAGES_PER_PAGE = 30;

export const RETENTION_NOTE =
  "As mensagens são eliminadas automaticamente 12 meses depois de chegarem.";

export function isMessageStatus(value: unknown): value is MessageStatus {
  return MESSAGE_STATUSES.includes(value as MessageStatus);
}

/** "Respondida" e "Arquivada" guardam quem tratou e quando; "Nova" e "Lida" limpam. */
export function messageStatusPatch(
  status: MessageStatus,
  actorId: string,
  now: Date,
): { status: MessageStatus; handled_by: string | null; handled_at: string | null } {
  const handled = status === "respondido" || status === "arquivado";
  return {
    status,
    handled_by: handled ? actorId : null,
    handled_at: handled ? now.toISOString() : null,
  };
}

/** Início da mensagem numa linha, para a caixa de entrada. */
export function messageExcerpt(text: string, max = 90): string {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length <= max ? line : `${line.slice(0, max - 1)}…`;
}

export function replyMailto(email: string, subjectLabel: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(`Re: ${subjectLabel}`)}`;
}

/** Filtro da caixa de entrada: vazio = todas exceto arquivadas. */
export function inboxStatusParam(value: unknown): MessageStatus | "" {
  return isMessageStatus(value) ? value : "";
}
