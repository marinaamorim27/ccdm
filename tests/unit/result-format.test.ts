import { describe, expect, it } from "vitest";
import { formatResult, VENUE_LABEL } from "@/lib/data/results";

describe("formatResult", () => {
  it("marcador", () =>
    expect(formatResult({ scoreFor: 3, scoreAgainst: 1, resultText: null })).toBe("3–1"));
  it("classificação", () =>
    expect(
      formatResult({ scoreFor: null, scoreAgainst: null, resultText: "2.º lugar, 100 m" }),
    ).toBe("2.º lugar, 100 m"));
  it("rótulos do local do jogo", () =>
    expect(VENUE_LABEL).toEqual({ casa: "Casa", fora: "Fora", neutro: "Neutro" }));
});
