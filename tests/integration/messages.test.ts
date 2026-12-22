import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { messageStatusPatch } from "@/lib/admin/messages/rules";
import { adminClient, createTestUser, deleteTestUser, userClient } from "../support/supabase";

const email = `mensagens-${randomUUID()}@exemplo.test`;
const password = `Senha-${randomUUID()}`;
const sender = {
  name: `Remetente ${randomUUID().slice(0, 8)}`,
  email: `remetente-${randomUUID().slice(0, 8)}@exemplo.pt`,
  message: `Texto privado ${randomUUID()}`,
};
let userId: string;
let messageId: string | undefined;

beforeAll(async () => {
  userId = (await createTestUser(email, password, { role: "direcao" })).id;
});

afterAll(async () => {
  if (messageId) {
    await adminClient().from("contact_messages").delete().eq("id", messageId);
    await adminClient().from("audit_logs").delete().eq("record_id", messageId);
  }
  await deleteTestUser(userId);
});

describe("mensagens no histórico", () => {
  it("tratar uma mensagem não copia dados pessoais para o histórico", async () => {
    const { data, error } = await adminClient()
      .from("contact_messages")
      .insert({ ...sender, subject: "socio", consent_at: new Date().toISOString() })
      .select("id")
      .single();
    if (error) throw error;
    const id: string = data.id;
    messageId = id;

    const direcao = await userClient(email, password);
    const { data: updated } = await direcao
      .from("contact_messages")
      .update(messageStatusPatch("respondido", userId, new Date()))
      .eq("id", id)
      .select("status, handled_by");
    expect(updated).toEqual([{ status: "respondido", handled_by: userId }]);

    const { data: logs } = await adminClient()
      .from("audit_logs")
      .select("action, record_label, changes")
      .eq("record_id", id);
    expect(logs?.length).toBeGreaterThanOrEqual(2);
    const text = JSON.stringify(logs);
    expect(text).not.toContain(sender.name);
    expect(text).not.toContain(sender.email);
    expect(text).not.toContain(sender.message);
    expect(text).toContain("respondido");
  });
});
