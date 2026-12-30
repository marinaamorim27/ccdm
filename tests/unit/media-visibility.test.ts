import { describe, expect, it } from "vitest";
import { MEDIA_REFERENCES, shouldBePublic } from "@/lib/admin/media/visibility";

describe("shouldBePublic", () => {
  it("sem utilizações fica privada", () => {
    expect(shouldBePublic([])).toBe(false);
  });
  it("só com rascunhos fica privada", () => {
    expect(shouldBePublic([{ published: false }, { published: false }])).toBe(false);
  });
  it("basta uma utilização publicada", () => {
    expect(shouldBePublic([{ published: false }, { published: true }])).toBe(true);
  });
});

describe("MEDIA_REFERENCES", () => {
  it("cobre todas as colunas da base de dados que apontam para media", () => {
    expect(MEDIA_REFERENCES.map((r) => `${r.table}.${r.column}`).sort()).toEqual(
      [
        "activity_section_items.photo_media_id",
        "activities.cover_media_id",
        "events.cover_media_id",
        "galleries.cover_media_id",
        "gallery_items.media_id",
        "news.cover_media_id",
        "pages.cover_media_id",
        "people.photo_media_id",
        "programs.cover_media_id",
      ].sort(),
    );
  });
});
