import { describe, expect, it } from "vitest";
import { checkUploadFile } from "@/lib/admin/media/file-check";

const MB = 1024 * 1024;

describe("checkUploadFile", () => {
  it("recusa ficheiros que não são imagens", () =>
    expect(checkUploadFile({ name: "a.pdf", type: "application/pdf", size: 1000 })).toBe(
      "«a.pdf» não é uma imagem.",
    ));
  it("recusa imagens com mais de 15 MB", () =>
    expect(checkUploadFile({ name: "b.jpg", type: "image/jpeg", size: 16 * MB })).toBe(
      "«b.jpg» tem mais de 15 MB.",
    ));
  it("aceita uma imagem de 2 MB", () =>
    expect(checkUploadFile({ name: "c.jpg", type: "image/jpeg", size: 2 * MB })).toBeNull());
});
