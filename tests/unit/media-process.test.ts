import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { MAX_UPLOAD_BYTES, MediaError, processImage } from "@/lib/admin/media/process";

async function jpeg(width: number, height: number, withGps = false) {
  let image = sharp({ create: { width, height, channels: 3, background: "#c0392b" } }).jpeg();
  if (withGps) {
    image = image.withExif({
      IFD0: { Make: "Telemovel de teste", Model: "Modelo X" },
      IFD3: {
        GPSLatitudeRef: "N",
        GPSLatitude: "41/1 20/1 0/1",
        GPSLongitudeRef: "W",
        GPSLongitude: "8/1 40/1 0/1",
      },
    });
  }
  return image.toBuffer();
}

describe("processImage", () => {
  it("a imagem de teste tem mesmo EXIF com GPS (controlo)", async () => {
    const meta = await sharp(await jpeg(400, 300, true)).metadata();
    expect(meta.exif).toBeDefined();
  });

  it("remove EXIF e GPS e devolve WebP", async () => {
    const out = await processImage(await jpeg(400, 300, true));
    const meta = await sharp(out.data).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
    expect(meta.icc).toBeUndefined();
    expect(out.data.includes(Buffer.from("Telemovel de teste"))).toBe(false);
    expect(out).toMatchObject({ width: 400, height: 300 });
  });

  it("reduz 4000x3000 para 2000x1500", async () => {
    const out = await processImage(await jpeg(4000, 3000));
    expect(out).toMatchObject({ width: 2000, height: 1500 });
  });

  it("não aumenta uma imagem pequena", async () => {
    const out = await processImage(await jpeg(300, 200));
    expect(out).toMatchObject({ width: 300, height: 200 });
  });

  it("aceita PNG", async () => {
    const png = await sharp({
      create: { width: 50, height: 50, channels: 4, background: "#ffffff" },
    })
      .png()
      .toBuffer();
    expect((await processImage(png)).width).toBe(50);
  });

  it("recusa texto com extensão jpg", async () => {
    await expect(processImage(Buffer.from("não sou imagem"))).rejects.toThrow(
      new MediaError("Este ficheiro não é uma imagem JPEG, PNG, WebP ou AVIF."),
    );
  });

  it("recusa SVG e GIF", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>');
    await expect(processImage(svg)).rejects.toThrow(MediaError);
    const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#000" } })
      .gif()
      .toBuffer();
    await expect(processImage(gif)).rejects.toThrow(MediaError);
  });

  it("recusa um ficheiro com mais de 15 MB antes de o descodificar", async () => {
    await expect(processImage(Buffer.alloc(MAX_UPLOAD_BYTES + 1))).rejects.toThrow(
      new MediaError("A fotografia tem mais de 15 MB."),
    );
  });
});
