"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { addLibraryPhoto } from "@/lib/admin/galleries/actions";
import { searchPhotos } from "@/lib/admin/media/actions";
import { photoLabel, type PhotoOption } from "@/lib/admin/media/options";
import { useReady } from "@/components/admin/use-ready";

/** "Juntar da biblioteca": procura fotografias já carregadas e junta-as à galeria. */
export function LibrarySearch({ galleryId }: { galleryId: string }) {
  const router = useRouter();
  const id = useId();
  const ready = useReady();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PhotoOption[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [searching, startSearch] = useTransition();
  const [adding, startAdd] = useTransition();

  function search(term: string) {
    startSearch(async () => setResults(await searchPhotos(term)));
  }

  function add(photo: PhotoOption) {
    const fd = new FormData();
    fd.set("gallery_id", galleryId);
    fd.set("media_id", photo.id);
    setError(null);
    startAdd(async () => {
      const result = await addLibraryPhoto({ status: "idle" }, fd);
      if (result.status === "error") {
        setError(result.message);
        return;
      }
      setAdded(true);
      dialogRef.current?.close();
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div>
        <button
          type="button"
          disabled={!ready}
          onClick={() => {
            setError(null);
            setAdded(false);
            dialogRef.current?.showModal();
            if (results === null) search("");
          }}
          className="min-h-11 border-2 border-ink bg-white px-4 font-medium"
        >
          Juntar da biblioteca
        </button>
      </div>
      {added ? (
        <p role="status" className="font-medium">
          Fotografia acrescentada.
        </p>
      ) : null}
      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-titulo`}
        className="m-auto max-h-[90vh] w-[min(48rem,calc(100vw-2rem))] border-2 border-ink bg-white p-4 text-ink backdrop:bg-ink/50 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={`${id}-titulo`} className="text-lg font-semibold">
            Juntar da biblioteca
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 px-2 underline"
          >
            Fechar
          </button>
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            search(query);
          }}
        >
          <label htmlFor={`${id}-pesquisa`} className="sr-only">
            Pesquisar pela legenda
          </label>
          <input
            id={`${id}-pesquisa`}
            type="search"
            placeholder="Pesquisar pela legenda"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-11 min-w-0 flex-1 border border-ink/30 px-3 text-base"
          />
          <button type="submit" className="min-h-11 border-2 border-ink px-4 font-medium">
            Pesquisar
          </button>
        </form>
        {error ? (
          <p role="alert" className="mt-4 font-medium text-accent-ink">
            {error}
          </p>
        ) : null}
        {searching ? <p className="mt-4 text-muted">A procurar…</p> : null}
        {adding ? <p className="mt-4 text-muted">A juntar…</p> : null}
        {!searching && results?.length === 0 ? (
          <p className="mt-4 text-muted">Nenhuma fotografia encontrada.</p>
        ) : null}
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {(results ?? []).map((photo) => (
            <li key={photo.id}>
              <button
                type="button"
                disabled={adding}
                onClick={() => add(photo)}
                aria-label={`Juntar «${photoLabel(photo.alt)}»`}
                className="block w-full border-2 border-transparent focus-visible:border-accent disabled:opacity-60"
              >
                {photo.thumbUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- miniatura privada por URL assinado de curta duração
                  <img src={photo.thumbUrl} alt="" className="aspect-[4/3] w-full object-cover" />
                ) : (
                  <span className="flex aspect-[4/3] items-center justify-center bg-paper-deep p-2 text-sm">
                    {photoLabel(photo.alt)}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </dialog>
    </div>
  );
}
