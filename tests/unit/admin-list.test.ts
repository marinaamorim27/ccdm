import { describe, expect, it } from "vitest";
import {
  displayStatusFilter,
  escapeLike,
  pageParam,
  statusParam,
  textParam,
} from "@/lib/admin/list";

describe("parâmetros das listas do painel", () => {
  it("página: número entre 1 e 10000, 1 por omissão", () => {
    expect(pageParam(undefined)).toBe(1);
    expect(pageParam("3")).toBe(3);
    expect(pageParam("-4")).toBe(1);
    expect(pageParam("abc")).toBe(1);
    expect(pageParam("999999")).toBe(10_000);
    expect(pageParam(["2", "3"])).toBe(1);
  });

  it("estado: só os estados conhecidos", () => {
    expect(statusParam("agendado")).toBe("agendado");
    expect(statusParam("published")).toBe("");
    expect(statusParam(undefined)).toBe("");
  });

  it("pesquisa: texto limitado e sem espaços nas pontas", () => {
    expect(textParam("  torneio ")).toBe("torneio");
    expect(textParam("x".repeat(500))).toHaveLength(100);
  });

  it("escapa os carateres especiais do ilike", () => {
    expect(escapeLike("50%_a\\b")).toBe("50\\%\\_a\\\\b");
  });

  it("filtro de estado usa a data atual entre aspas", () => {
    const now = new Date("2026-12-22T12:00:00Z");
    expect(displayStatusFilter("agendado", now)).toBe(
      'and(status.eq.published,published_at.gt."2026-12-22T12:00:00.000Z")',
    );
    expect(displayStatusFilter("rascunho", now)).toBe("and(status.eq.draft,published_at.is.null)");
  });
});
