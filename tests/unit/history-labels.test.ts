import { describe, expect, it } from "vitest";
import {
  adminHref,
  AUDITED_TABLES,
  describeEntry,
  FIELD_LABEL,
  formatChange,
  TABLE_LABEL,
} from "@/lib/admin/history/labels";

const uuid = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";

describe("dicionário do histórico", () => {
  it("tem as 18 tabelas com histórico, todas com nome", () => {
    expect(AUDITED_TABLES).toHaveLength(18);
    for (const table of AUDITED_TABLES) expect(TABLE_LABEL[table].noun).toBeTruthy();
  });

  it("traduz os campos mais comuns", () => {
    for (const field of ["title", "name", "label", "value", "status", "published_at", "is_public"])
      expect(FIELD_LABEL[field]).toBeTruthy();
  });
});

describe("describeEntry", () => {
  it("frases por ação", () => {
    expect(describeEntry({ action: "publish", table: "news", label: "Festa" })).toBe(
      "publicou a notícia «Festa»",
    );
    expect(describeEntry({ action: "update", table: "contact_information", label: "Email" })).toBe(
      "alterou o contacto «Email»",
    );
    expect(describeEntry({ action: "insert", table: "events", label: "Torneio" })).toBe(
      "criou o evento «Torneio»",
    );
    expect(describeEntry({ action: "unpublish", table: "pages", label: "Missão" })).toBe(
      "retirou do site a página «Missão»",
    );
    expect(describeEntry({ action: "role_change", table: "profiles", label: "Maria" })).toBe(
      "mudou a função de «Maria»",
    );
  });

  it.each([
    ["role_change", "Rui", "mudou a função de «Rui»"],
    ["update", "Rui", "alterou o perfil «Rui»"],
    ["delete", "Rui", "eliminou o perfil «Rui»"],
    ["insert", "", "criou um perfil"],
  ] as const)("perfis: %s", (action, label, phrase) => {
    expect(describeEntry({ action, table: "profiles", label })).toBe(phrase);
  });

  it("desativar e reativar uma conta não se descreve como mudar a função", () => {
    const entry = (changes: Record<string, unknown>) =>
      describeEntry({ action: "role_change", table: "profiles", label: "Maria", changes });
    expect(entry({ is_active: { antes: true, depois: false } })).toBe(
      "desativou a conta de «Maria»",
    );
    expect(entry({ is_active: { antes: false, depois: true } })).toBe(
      "reativou a conta de «Maria»",
    );
    expect(entry({ role: { antes: "editor", depois: "direcao" } })).toBe(
      "mudou a função de «Maria»",
    );
    expect(
      entry({
        role: { antes: "editor", depois: "direcao" },
        is_active: { antes: true, depois: false },
      }),
    ).toBe("mudou a função de «Maria»");
    expect(
      describeEntry({
        action: "role_change",
        table: "profiles",
        label: "",
        changes: { is_active: { antes: true, depois: false } },
      }),
    ).toBe("desativou a conta de um perfil sem nome");
  });

  it("mudar a função de um perfil sem nome", () => {
    expect(describeEntry({ action: "role_change", table: "profiles", label: "" })).toBe(
      "mudou a função de um perfil sem nome",
    );
  });

  it("sem nome usa o artigo indefinido", () => {
    expect(describeEntry({ action: "insert", table: "schedules", label: null })).toBe(
      "criou um horário",
    );
    expect(describeEntry({ action: "update", table: "gallery_items", label: null })).toBe(
      "alterou uma fotografia da galeria",
    );
  });

  it("as fotografias não mostram o caminho do ficheiro", () => {
    expect(describeEntry({ action: "insert", table: "media", label: "originais/abc.jpg" })).toBe(
      "criou uma fotografia",
    );
  });

  it("as mensagens mostram o assunto, nunca dados pessoais", () => {
    expect(
      describeEntry({ action: "delete", table: "contact_messages", label: "Mensagem (geral)" }),
    ).toBe("eliminou a mensagem «Pedido de informação»");
  });
});

describe("formatChange", () => {
  it("identificadores e campos desconhecidos ficam como alterado", () => {
    expect(formatChange("cover_media_id", { antes: uuid, depois: other })).toEqual({
      label: "Fotografia",
      text: "alterado",
    });
    expect(formatChange("coluna_nova", { antes: 1, depois: 2 })).toEqual({
      label: "Outro campo",
      text: "alterado",
    });
    expect(formatChange("body", "alterado")).toEqual({ label: "Texto", text: "alterado" });
  });

  it("valores simples mostram antes → depois", () => {
    expect(formatChange("is_public", { antes: true, depois: false }).text).toBe("sim → não");
    expect(formatChange("status", { antes: "draft", depois: "published" }).text).toBe(
      "rascunho → publicado",
    );
    expect(formatChange("status", { antes: "novo", depois: "respondido" }).text).toBe(
      "nova → respondida",
    );
    expect(formatChange("title", { antes: null, depois: "Festa" }).text).toBe("vazio → Festa");
    expect(formatChange("sort_order", { antes: 10, depois: 20 }).text).toBe("10 → 20");
    expect(formatChange("role", { antes: "editor", depois: "direcao" }).text).toBe(
      "Editor → Direção",
    );
  });

  it("datas em hora de Lisboa", () => {
    expect(
      formatChange("published_at", {
        antes: null,
        depois: "2026-07-01T09:30:00+00:00",
      }).text,
    ).toBe("vazio → 1 de julho de 2026, 10:30");
  });

  it("texto comprido fica como alterado", () => {
    expect(formatChange("summary", { antes: "a", depois: "b".repeat(121) }).text).toBe("alterado");
  });
});

describe("adminHref", () => {
  it("leva à página do painel quando existe", () => {
    expect(adminHref("news", uuid)).toBe(`/admin/noticias/${uuid}`);
    expect(adminHref("pages", uuid)).toBe("/admin/paginas");
    expect(adminHref("contact_information", uuid)).toBe("/admin/contactos");
    expect(adminHref("contact_messages", uuid)).toBe(`/admin/mensagens/${uuid}`);
    expect(adminHref("schedules", uuid)).toBeNull();
  });
});
