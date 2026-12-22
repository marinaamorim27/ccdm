import { randomUUID } from "node:crypto";
import { MAX_UPLOAD_BYTES, MediaError, processImage } from "@/lib/admin/media/process";
import type { Db } from "@/lib/admin/media/types";
import { PRIVATE_BUCKET } from "@/lib/admin/media/visibility";

const UPLOAD_PATH = /^envios\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type IngestInput = { uploadPath: string; alt: string; caption?: string; credit?: string };

/**
 * Transforma um envio (ficheiro tal como veio do browser) numa fotografia da
 * biblioteca: valida, limpa os metadados, grava em `fotografias/` e cria a
 * linha em `media`. Se algum passo falhar, não deixa nada para trás.
 */
export async function ingestUpload(supabase: Db, input: IngestInput): Promise<{ id: string }> {
  if (!UPLOAD_PATH.test(input.uploadPath))
    throw new MediaError("Envio inválido. Volte a carregar a fotografia.");
  const alt = input.alt.trim();
  if (!alt) throw new MediaError("Escreva o texto alternativo.");

  const bucket = supabase.storage.from(PRIVATE_BUCKET);
  try {
    const { data: blob, error } = await bucket.download(input.uploadPath);
    if (error || !blob)
      throw new MediaError("O envio não foi encontrado. Volte a carregar a fotografia.");
    if (blob.size > MAX_UPLOAD_BYTES) throw new MediaError("A fotografia tem mais de 15 MB.");

    const image = await processImage(Buffer.from(await blob.arrayBuffer()));
    const path = `fotografias/${randomUUID()}.webp`;
    const { error: uploadError } = await bucket.upload(path, image.data, {
      contentType: "image/webp",
      upsert: false,
    });
    if (uploadError) throw new MediaError("Não foi possível guardar a fotografia. Tente de novo.");

    const { data: row, error: insertError } = await supabase
      .from("media")
      .insert({
        bucket: PRIVATE_BUCKET,
        storage_path: path,
        mime_type: "image/webp",
        width: image.width,
        height: image.height,
        size_bytes: image.data.byteLength,
        alt_text: alt,
        caption: input.caption?.trim() || null,
        credit: input.credit?.trim() || null,
      })
      .select("id")
      .single();
    if (insertError || !row) {
      await bucket.remove([path]);
      throw new MediaError("Não foi possível guardar a fotografia. Tente de novo.");
    }
    return { id: row.id };
  } finally {
    // O envio original (com os metadados da câmara) nunca fica guardado.
    await bucket.remove([input.uploadPath]);
  }
}
