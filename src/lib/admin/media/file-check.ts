/** Tamanho máximo de uma fotografia enviada (também verificado no servidor). */
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

/** Verificação no browser, antes de enviar: devolve a razão da recusa ou null. */
export function checkUploadFile(file: { name: string; type: string; size: number }): string | null {
  if (!file.type.startsWith("image/")) return `«${file.name}» não é uma imagem.`;
  if (file.size > MAX_UPLOAD_BYTES) return `«${file.name}» tem mais de 15 MB.`;
  return null;
}
