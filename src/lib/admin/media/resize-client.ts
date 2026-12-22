/**
 * Reduz a fotografia no browser antes do envio (menos dados móveis e envios
 * mais rápidos). Não é uma proteção: o servidor volta a validar e a limpar
 * tudo. Se o browser não conseguir ler a imagem, envia o ficheiro original.
 */
export async function resizeForUpload(file: File, maxEdge = 2560): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9),
    );
    return blob ?? file;
  } catch {
    return file;
  }
}
