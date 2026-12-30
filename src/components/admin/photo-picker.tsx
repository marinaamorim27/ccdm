"use client";

import { useId, useRef, useState, useTransition } from "react";
import { PhotoUploader } from "@/components/admin/photo-uploader";
import { searchPhotos } from "@/lib/admin/media/actions";
import { photoLabel, type PhotoOption } from "@/lib/admin/media/options";
import { useReady } from "@/components/admin/use-ready";

function Thumb({ photo, className }: { photo: PhotoOption; className?: string }) {
  if (!photo.thumbUrl) {
    return (
      <span
        className={`flex items-center justify-center bg-paper-deep p-2 text-sm ${className ?? ""}`}
      >
        {photoLabel(photo.alt)}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- miniatura privada por URL assinado de curta duração
    <img
      src={photo.thumbUrl}
      alt={photoLabel(photo.alt)}
      className={`object-cover ${className ?? ""}`}
    />
  );
}

/**
 * Escolha da fotografia de capa. Guarda o id num campo escondido do
 * formulário; a permissão e a visibilidade são decididas no servidor.
 */
export function PhotoPicker({
  name,
  label = "Fotografia de capa",
  initial,
  onChange,
  round = false,
  wide = false,
}: {
  name: string;
  label?: string;
  initial: PhotoOption | null;
  onChange?: () => void;
  /** Mostra a fotografia como sai no site: pequena e redonda. */
  round?: boolean;
  /** Na coluna do lado: a fotografia ocupa a largura e os botões só aparecem para trocar. */
  wide?: boolean;
}) {
  const id = useId();
  const ready = useReady();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<PhotoOption | null>(initial);
  const [uploading, setUploading] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const showChoices = !wide || !selected || replacing;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PhotoOption[] | null>(null);
  const [searching, startSearch] = useTransition();

  function pick(photo: PhotoOption | null) {
    setSelected(photo);
    setReplacing(false);
    setUploading(false);
    onChange?.();
  }

  function search(term: string) {
    startSearch(async () => setResults(await searchPhotos(term)));
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="font-medium">
        {label} <span className="font-normal text-muted">(opcional)</span>
      </legend>
      <input type="hidden" name={name} value={selected?.id ?? ""} />
      {selected ? (
        <div className="flex flex-wrap items-end gap-4">
          <Thumb
            photo={selected}
            className={
              round
                ? "size-20 rounded-full object-[50%_25%]"
                : wide
                  ? "aspect-[4/3] w-full border border-ink/15"
                  : "h-32 w-48 max-w-full border border-ink/15"
            }
          />
          {wide ? (
            <button
              type="button"
              disabled={!ready}
              aria-expanded={replacing}
              onClick={() => setReplacing((value) => !value)}
              className="min-h-11 underline underline-offset-4"
            >
              Trocar fotografia
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => pick(null)}
            className="min-h-11 underline underline-offset-4"
          >
            {wide ? "Remover" : "Remover fotografia"}
          </button>
        </div>
      ) : (
        <p className="text-muted">Sem fotografia.</p>
      )}
      <div hidden={!showChoices} className="flex flex-wrap gap-3 [&[hidden]]:hidden">
        <button
          type="button"
          disabled={!ready}
          aria-expanded={uploading}
          aria-controls={`${id}-carregar`}
          onClick={() => setUploading((value) => !value)}
          className="min-h-11 border-2 border-ink bg-white px-4 font-medium"
        >
          Carregar fotografia
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={() => {
            dialogRef.current?.showModal();
            if (results === null) search("");
          }}
          className="min-h-11 border-2 border-ink bg-white px-4 font-medium"
        >
          Escolher da biblioteca
        </button>
      </div>
      {uploading && showChoices ? (
        <div
          id={`${id}-carregar`}
          className={wide ? "border-t border-ink/15 pt-4" : "border border-ink/15 bg-white p-4"}
        >
          <PhotoUploader onUploaded={pick} />
        </div>
      ) : null}
      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-titulo`}
        className="m-auto max-h-[90vh] w-[min(48rem,calc(100vw-2rem))] border-2 border-ink bg-white p-4 text-ink backdrop:bg-ink/50 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={`${id}-titulo`} className="text-lg font-semibold">
            Escolher da biblioteca
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 px-2 underline"
          >
            Fechar
          </button>
        </div>
        <div className="mt-3 flex gap-2">
          <label htmlFor={`${id}-pesquisa`} className="sr-only">
            Pesquisar pela legenda
          </label>
          <input
            id={`${id}-pesquisa`}
            type="search"
            form="nenhum"
            placeholder="Pesquisar pela legenda"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                search(query);
              }
            }}
            className="h-11 min-w-0 flex-1 border border-ink/30 px-3 text-base"
          />
          <button
            type="button"
            onClick={() => search(query)}
            className="min-h-11 border-2 border-ink px-4 font-medium"
          >
            Pesquisar
          </button>
        </div>
        {searching ? <p className="mt-4 text-muted">A procurar…</p> : null}
        {!searching && results?.length === 0 ? (
          <p className="mt-4 text-muted">Nenhuma fotografia encontrada.</p>
        ) : null}
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {(results ?? []).map((photo) => (
            <li key={photo.id}>
              <button
                type="button"
                onClick={() => {
                  pick(photo);
                  dialogRef.current?.close();
                }}
                className="block w-full border-2 border-transparent focus-visible:border-accent"
              >
                <Thumb photo={photo} className="aspect-[4/3] w-full" />
                <span className="sr-only">Escolher</span>
              </button>
            </li>
          ))}
        </ul>
      </dialog>
    </fieldset>
  );
}
