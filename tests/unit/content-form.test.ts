import { describe, expect, it } from "vitest";
import { parseIntent, publicationPatch, savedNotice, savedPath } from "@/lib/admin/content-form";

const now = new Date("2026-12-22T12:00:00Z");

describe("publicationPatch", () => {
  it("guardar mantém o estado", () => {
    expect(
      publicationPatch(
        "save",
        { status: "published", published_at: "2026-12-01T10:00:00Z" },
        null,
        now,
      ),
    ).toEqual({});
  });

  it("retirar do site passa a rascunho sem mexer na data", () => {
    expect(
      publicationPatch(
        "unpublish",
        { status: "published", published_at: "2026-12-01T10:00:00Z" },
        null,
        now,
      ),
    ).toEqual({ status: "draft" });
  });

  it("publicar um rascunho novo deixa a data ao cuidado da base de dados", () => {
    expect(publicationPatch("publish", null, null, now)).toEqual({
      status: "published",
      published_at: null,
    });
  });

  it("voltar a publicar mantém a data original", () => {
    expect(
      publicationPatch(
        "publish",
        { status: "draft", published_at: "2026-12-01T10:00:00Z" },
        null,
        now,
      ),
    ).toEqual({ status: "published", published_at: "2026-12-01T10:00:00Z" });
  });

  it("publicar um conteúdo agendado publica agora", () => {
    expect(
      publicationPatch(
        "publish",
        { status: "published", published_at: "2026-12-30T10:00:00Z" },
        null,
        now,
      ),
    ).toEqual({ status: "published", published_at: now.toISOString() });
  });

  it("agendar usa a data escolhida, mesmo no passado", () => {
    expect(publicationPatch("schedule", null, "2026-12-01T10:00:00.000Z", now)).toEqual({
      status: "published",
      published_at: "2026-12-01T10:00:00.000Z",
    });
  });

  it("agendar sem data é um erro de programação", () => {
    expect(() => publicationPatch("schedule", null, null, now)).toThrow();
  });
});

describe("parseIntent", () => {
  it("lê o botão carregado e usa 'save' por omissão", () => {
    const fd = new FormData();
    expect(parseIntent(fd)).toBe("save");
    fd.set("intent", "publish");
    expect(parseIntent(fd)).toBe("publish");
    fd.set("intent", "apagar-tudo");
    expect(parseIntent(fd)).toBe("save");
  });
});

describe("voltar à lista depois de gravar", () => {
  it("leva a confirmação no endereço e mantém os filtros pedidos", () => {
    expect(savedPath("/admin/noticias", "publish")).toBe("/admin/noticias?guardado=publish");
    expect(savedPath("/admin/eventos", "save", { quando: "passados" })).toBe(
      "/admin/eventos?quando=passados&guardado=save",
    );
  });

  it("só mostra mensagens conhecidas", () => {
    expect(savedNotice("schedule")).toBe("Agendado.");
    expect(savedNotice(undefined)).toBeNull();
    expect(savedNotice("outra coisa")).toBeNull();
    expect(savedNotice(["save", "publish"])).toBeNull();
  });
});
