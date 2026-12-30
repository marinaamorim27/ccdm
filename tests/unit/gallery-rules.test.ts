import { describe, expect, it } from "vitest";
import { coverForPublish, galleryPublishError } from "@/lib/admin/galleries/rules";

const NO_PHOTOS = "Acrescente pelo menos uma fotografia antes de publicar.";

describe("galleryPublishError", () => {
  it("publicar ou agendar sem fotografias é recusado", () => {
    expect(galleryPublishError("publish", 0)).toBe(NO_PHOTOS);
    expect(galleryPublishError("schedule", 0)).toBe(NO_PHOTOS);
  });
  it("guardar rascunho sem fotografias é permitido", () => {
    expect(galleryPublishError("save", 0)).toBeNull();
    expect(galleryPublishError("unpublish", 0)).toBeNull();
  });
  it("com fotografias publica", () => expect(galleryPublishError("publish", 3)).toBeNull());
});

describe("coverForPublish", () => {
  it("mantém a capa se ainda estiver na galeria", () =>
    expect(coverForPublish("b", ["a", "b"])).toBe("b"));
  it("usa a primeira se a capa já não estiver na galeria", () =>
    expect(coverForPublish("x", ["a", "b"])).toBe("a"));
  it("usa a primeira se não houver capa", () => expect(coverForPublish(null, ["a"])).toBe("a"));
  it("sem fotografias não há capa", () => expect(coverForPublish(null, [])).toBeNull());
});
