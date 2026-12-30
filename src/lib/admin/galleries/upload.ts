/**
 * Envia ficheiros com um número limitado de envios em paralelo. Cada envio é
 * independente: os que falham não impedem os outros.
 * `worker` devolve null quando correu bem, ou a mensagem de erro.
 */
export async function runUploads<T>(
  files: T[],
  worker: (file: T) => Promise<string | null>,
  concurrency = 2,
  onProgress?: (done: number) => void,
): Promise<{ file: T; error: string }[]> {
  const failed: { file: T; index: number; error: string }[] = [];
  let next = 0;
  let done = 0;
  async function lane() {
    while (next < files.length) {
      const index = next++;
      const file = files[index] as T;
      let error: string | null;
      try {
        error = await worker(file);
      } catch {
        error = "Falhou o envio.";
      }
      if (error) failed.push({ file, index, error });
      done += 1;
      onProgress?.(done);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, files.length) }, lane));
  return failed.sort((a, b) => a.index - b.index).map(({ file, error }) => ({ file, error }));
}

/** Frase final do carregamento. */
export function summarizeUpload(total: number, failed: { name: string; error: string }[]): string {
  const ok = total - failed.length;
  if (failed.length === 0)
    return ok === 1 ? "1 fotografia acrescentada." : `${ok} fotografias acrescentadas.`;
  return `${ok} acrescentadas; ${failed.length} ${failed.length === 1 ? "falhou" : "falharam"}:`;
}
