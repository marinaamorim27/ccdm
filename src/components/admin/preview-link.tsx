import type { PreviewKind } from "@/lib/preview/paths";

/**
 * Abre noutra aba a página pública com o rascunho (pré-visualização). Só
 * funciona com sessão da equipa: a rota volta a confirmar o acesso.
 */
export function PreviewLink({ kind, id }: { kind: PreviewKind; id: string }) {
  return (
    <a
      href={`/api/pre-visualizar?tipo=${kind}&id=${encodeURIComponent(id)}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center underline underline-offset-4"
    >
      Pré-visualizar<span className="sr-only"> (abre num novo separador)</span>
    </a>
  );
}
