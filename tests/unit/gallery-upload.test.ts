import { describe, expect, it } from "vitest";
import { SESSION_EXPIRED } from "@/lib/admin/messages";
import { runUploads, summarizeUpload } from "@/lib/admin/galleries/upload";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("runUploads", () => {
  it("nunca envia mais de 2 ao mesmo tempo", async () => {
    let running = 0;
    let max = 0;
    const done: number[] = [];
    const failed = await runUploads(
      [1, 2, 3, 4, 5],
      async () => {
        running += 1;
        max = Math.max(max, running);
        await wait(10);
        running -= 1;
        return null;
      },
      2,
      (count) => done.push(count),
    );
    expect(max).toBe(2);
    expect(failed).toEqual([]);
    expect(done.at(-1)).toBe(5);
  });

  it("uma exceção conta como falha do ficheiro", async () => {
    const failed = await runUploads(["a", "b"], async (file) => {
      if (file === "b") throw new Error("rede");
      return null;
    });
    expect(failed).toEqual([{ file: "b", error: "Falhou o envio." }]);
  });

  it("a sessão terminada aparece como erro do ficheiro", async () => {
    const failed = await runUploads(["a"], async () => SESSION_EXPIRED);
    expect(failed).toEqual([{ file: "a", error: SESSION_EXPIRED }]);
  });
});

describe("summarizeUpload", () => {
  it("sem falhas", () => {
    expect(summarizeUpload(3, [])).toBe("3 fotografias acrescentadas.");
    expect(summarizeUpload(1, [])).toBe("1 fotografia acrescentada.");
  });
  it("com falhas", () => {
    const a = { name: "a.jpg", error: "x" };
    expect(summarizeUpload(40, [a, a])).toBe("38 acrescentadas; 2 falharam:");
    expect(summarizeUpload(3, [a])).toBe("2 acrescentadas; 1 falhou:");
  });
});
