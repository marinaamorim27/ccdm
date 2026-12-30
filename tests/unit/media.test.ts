import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
  publicEnv: () => ({ NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:64321" }),
}));

import { publicMediaUrl } from "@/lib/media";

describe("publicMediaUrl", () => {
  it("aponta para o bucket público e codifica cada segmento do caminho", () => {
    expect(publicMediaUrl("a b/c.webp")).toBe(
      "http://127.0.0.1:64321/storage/v1/object/public/media-public/a%20b/c.webp",
    );
  });

  it("não deixa sair do bucket com segmentos relativos", () => {
    expect(publicMediaUrl("../media-private/x.webp")).toBe(
      "http://127.0.0.1:64321/storage/v1/object/public/media-public/media-private/x.webp",
    );
  });
});
