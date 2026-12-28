import { describe, expect, it } from "vitest";
import { formKey } from "@/lib/admin/form-key";

describe("formKey", () => {
  const cover = { id: "1", alt: "Capa", thumbUrl: "https://exemplo.test/a?token=1" };

  it("muda quando os dados gravados mudam", () => {
    expect(formKey({ title: "A" }, "rascunho")).not.toBe(formKey({ title: "B" }, "rascunho"));
    expect(formKey({ title: "A" }, "rascunho")).not.toBe(formKey({ title: "A" }, "publicado"));
  });

  it("não muda só porque o endereço assinado da miniatura mudou", () => {
    expect(formKey({ cover })).toBe(
      formKey({ cover: { ...cover, thumbUrl: "https://exemplo.test/a?token=2" } }),
    );
  });
});
