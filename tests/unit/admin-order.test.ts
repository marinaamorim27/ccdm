import { describe, expect, it } from "vitest";
import { orderValues, reorder } from "@/lib/admin/order";

describe("reorder", () => {
  it("sobe e desce um elemento", () => {
    expect(reorder(["a", "b", "c"], "b", "up")).toEqual(["b", "a", "c"]);
    expect(reorder(["a", "b", "c"], "b", "down")).toEqual(["a", "c", "b"]);
  });
  it("não faz nada nos limites nem com id desconhecido", () => {
    expect(reorder(["a", "b"], "a", "up")).toBeNull();
    expect(reorder(["a", "b"], "b", "down")).toBeNull();
    expect(reorder(["a", "b"], "z", "up")).toBeNull();
  });
  it("normaliza a ordem em dezenas", () => {
    expect(orderValues(["x", "y"])).toEqual([
      { id: "x", sort_order: 10 },
      { id: "y", sort_order: 20 },
    ]);
  });
});
