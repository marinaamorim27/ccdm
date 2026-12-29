import sharp from "sharp";

import { MAX_UPLOAD_BYTES } from "@/lib/admin/media/file-check";
import { withoutStrayEdges } from "@/lib/admin/media/stray-edge";

export { MAX_UPLOAD_BYTES };
export const MAX_EDGE = 2000;

/** Erro com uma mensagem pronta a mostrar a quem está a carregar a fotografia. */
export class MediaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MediaError";
  }
}

const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp", "heif"]);
const NOT_AN_IMAGE = "Este ficheiro não é uma imagem JPEG, PNG, WebP ou AVIF.";

/**
 * Prepara uma fotografia para guardar: confirma o tipo real pelo conteúdo,
 * roda conforme a orientação da câmara, reduz, corta uma tira branca que tenha
 * ficado numa margem e regrava em WebP. O sharp não
 * copia metadados (EXIF, GPS, perfis) a não ser que se peça, e não se pede.
 */
export async function processImage(
  input: Buffer,
): Promise<{ data: Buffer; width: number; height: number }> {
  if (input.byteLength > MAX_UPLOAD_BYTES) throw new MediaError("A fotografia tem mais de 15 MB.");

  let format: string | undefined;
  try {
    format = (await sharp(input).metadata()).format;
  } catch {
    throw new MediaError(NOT_AN_IMAGE);
  }
  if (!format || !ACCEPTED_FORMATS.has(format)) throw new MediaError(NOT_AN_IMAGE);

  try {
    const raw = await sharp(input, { failOn: "error" })
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { width, height, channels } = raw.info;
    const clean = sharp(raw.data, { raw: { width, height, channels } });
    const keep = withoutStrayEdges({ data: raw.data, width, height, channels });
    if (keep) clean.extract(keep);
    const { data, info } = await clean.webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  } catch {
    throw new MediaError("Não foi possível ler esta fotografia. Experimente outra.");
  }
}

export const THUMB_EDGE = 400;

/** Miniatura para as listas do painel (a partir da imagem já limpa). */
export async function makeThumbnail(image: Buffer): Promise<Buffer> {
  return sharp(image)
    .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 70 })
    .toBuffer();
}
