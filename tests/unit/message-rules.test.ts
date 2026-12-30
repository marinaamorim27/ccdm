import { describe, expect, it } from "vitest";
import {
  inboxStatusParam,
  messageExcerpt,
  messageStatusPatch,
  MESSAGE_STATUS_LABEL,
  replyMailto,
} from "@/lib/admin/messages/rules";

const id = "00000000-0000-4000-8000-000000000001";
const now = new Date("2026-12-22T10:00:00Z");

describe("regras das mensagens", () => {
  it("rótulos dos estados", () => {
    expect(MESSAGE_STATUS_LABEL).toEqual({
      novo: "Nova",
      lido: "Lida",
      respondido: "Respondida",
      arquivado: "Arquivada",
    });
  });
  it("respondida e arquivada guardam quem tratou e quando", () => {
    expect(messageStatusPatch("respondido", id, now)).toEqual({
      status: "respondido",
      handled_by: id,
      handled_at: "2026-12-22T10:00:00.000Z",
    });
    expect(messageStatusPatch("arquivado", id, now).handled_by).toBe(id);
  });
  it("nova e lida limpam quem tratou", () => {
    expect(messageStatusPatch("lido", id, now)).toEqual({
      status: "lido",
      handled_by: null,
      handled_at: null,
    });
    expect(messageStatusPatch("novo", id, now).handled_at).toBeNull();
  });
  it("resumo numa linha", () => {
    expect(messageExcerpt("a\n\n b", 90)).toBe("a b");
    const long = messageExcerpt("x".repeat(200), 90);
    expect(long).toHaveLength(90);
    expect(long.endsWith("…")).toBe(true);
  });
  it("responder por email", () => {
    expect(replyMailto("a@b.pt", "Ser sócio")).toBe(
      "mailto:a@b.pt?subject=Re%3A%20Ser%20s%C3%B3cio",
    );
  });
  it("filtro de estado", () => {
    expect(inboxStatusParam("x")).toBe("");
    expect(inboxStatusParam(undefined)).toBe("");
    expect(inboxStatusParam("arquivado")).toBe("arquivado");
  });
});
