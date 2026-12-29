import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { processImage } from "@/lib/admin/media/process";

type Edges = { left?: number; right?: number; top?: number; bottom?: number };

/** Cartaz de 1080 × 1350 com fundo escuro e margens brancas do tamanho pedido. */
async function poster(edges: Edges, background = "#204060") {
  const { left = 0, right = 0, top = 0, bottom = 0 } = edges;
  const inner = await sharp({
    create: { width: 1080 - left - right, height: 1350 - top - bottom, channels: 3, background },
  })
    .png()
    .toBuffer();
  return sharp({ create: { width: 1080, height: 1350, channels: 3, background: "white" } })
    .composite([{ input: inner, left, top }])
    .jpeg({ quality: 90 })
    .toBuffer();
}

async function size(edges: Edges, background?: string) {
  const { width, height } = await processImage(await poster(edges, background));
  return { width, height };
}

describe("tira branca numa margem", () => {
  it("é cortada, e a imagem acaba no próprio cartaz", async () => {
    const { data, width, height } = await processImage(await poster({ right: 9 }));
    expect(height).toBe(1350);
    expect(width).toBeLessThanOrEqual(1071);
    expect(width).toBeGreaterThanOrEqual(1069);
    const { data: pixels, info } = await sharp(data).raw().toBuffer({ resolveWithObject: true });
    expect(pixels[(info.width - 1) * info.channels]).toBeLessThan(120);
  });

  it("também em baixo", async () => {
    const { width, height } = await size({ bottom: 10 });
    expect(width).toBe(1080);
    expect(height).toBeLessThanOrEqual(1340);
    expect(height).toBeGreaterThanOrEqual(1338);
  });

  it.each([
    ["sem tira", {}, undefined],
    ["margem larga, posta de propósito", { right: 120 }, undefined],
    ["moldura a toda a volta", { left: 9, right: 9, top: 9, bottom: 9 }, undefined],
    ["cartaz de fundo branco", {}, "white"],
  ] as const)("não mexe: %s", async (_name, edges, background) => {
    expect(await size(edges, background)).toEqual({ width: 1080, height: 1350 });
  });
});
