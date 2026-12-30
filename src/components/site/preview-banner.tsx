import { container } from "@/components/site/page-parts";
import { exitPreview } from "@/lib/preview/actions";

/** Faixa no topo das páginas abertas em pré-visualização. */
export function PreviewBanner({ path }: { path: string }) {
  return (
    <div
      role="region"
      aria-label="Pré-visualização"
      className="border-b-4 border-accent bg-paper-deep text-ink"
    >
      <div className={`${container} flex flex-wrap items-center justify-between gap-3 py-3`}>
        <p className="font-semibold">
          Pré-visualização. Esta página mostra o rascunho e pode ainda não estar publicada.
        </p>
        <form action={exitPreview}>
          <input type="hidden" name="path" value={path} />
          <button
            type="submit"
            className="min-h-11 border-2 border-ink px-4 py-2 font-semibold hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Sair da pré-visualização
          </button>
        </form>
      </div>
    </div>
  );
}
