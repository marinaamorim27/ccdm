/**
 * Chave de um formulário de edição: muda quando os dados gravados mudam.
 * O Next guarda as páginas já visitadas com o estado que tinham; sem isto, ao
 * reabrir um conteúdo depois de o gravar, os campos mostravam os valores de
 * antes. O endereço da miniatura fica de fora porque é assinado e muda a cada
 * leitura, o que apagaria alterações por guardar.
 */
export function formKey(...saved: unknown[]): string {
  return JSON.stringify(saved, (name, value) => (name === "thumbUrl" ? undefined : value));
}
