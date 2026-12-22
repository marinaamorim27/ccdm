"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { TextField } from "@/components/admin/form-fields";
import { addUploadToGallery } from "@/lib/admin/galleries/actions";
import { runUploads, summarizeUpload } from "@/lib/admin/galleries/upload";
import { requestUpload } from "@/lib/admin/media/actions";
import { checkUploadFile } from "@/lib/admin/media/file-check";
import { resizeForUpload } from "@/lib/admin/media/resize-client";
import { createClient } from "@/lib/supabase/client";

const ALT_HINT =
  "Descreva o que se vê, por exemplo «Jogo CCDM contra Adversário, 13 de dezembro». Depois pode melhorar o texto de cada fotografia.";
const MINORS_NOTICE = "Fotografias de menores precisam de autorização dos pais.";

type Failure = { file: File; error: string };

/** Envia uma fotografia para o bucket privado e junta-a à galeria. */
async function uploadOne(galleryId: string, file: File, alt: string): Promise<string | null> {
  const invalid = checkUploadFile(file);
  if (invalid) return invalid;
  const blob = await resizeForUpload(file);
  const ticket = await requestUpload();
  if (!ticket.ok) return ticket.error;
  const { error } = await createClient()
    .storage.from("media-private")
    .uploadToSignedUrl(ticket.path, ticket.token, blob, {
      contentType: blob.type || "image/jpeg",
    });
  if (error) return `«${file.name}» não foi aceite. Use uma fotografia JPEG, PNG ou WebP.`;
  const result = await addUploadToGallery(galleryId, ticket.path, alt);
  return result.ok ? null : result.error;
}

/**
 * Carregar várias fotografias de uma vez, com um texto alternativo comum.
 * Cada fotografia sobe por si (duas de cada vez): as que falham não impedem
 * as outras e podem ser reenviadas com "Tentar de novo".
 */
export function GalleryUploader({ galleryId }: { galleryId: string }) {
  const router = useRouter();
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [alt, setAlt] = useState("");
  const [altError, setAltError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [result, setResult] = useState<{ summary: string; failed: Failure[] } | null>(null);
  const running = progress !== null;

  // Num telemóvel lento, os ficheiros podem ter sido escolhidos antes de a
  // página ficar interativa; nesse caso o evento perdeu-se e é lido aqui.
  useEffect(() => {
    const chosen = fileRef.current?.files;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lê uma escolha feita antes de a página ficar interativa
    if (chosen?.length) setFiles([...chosen]);
  }, []);

  async function upload(list: File[]) {
    if (!alt.trim()) {
      setAltError("Escreva o texto alternativo.");
      return;
    }
    setAltError(null);
    setResult(null);
    setProgress({ done: 0, total: list.length });
    const failed = await runUploads(
      list,
      (file) => uploadOne(galleryId, file, alt),
      2,
      (done) => setProgress({ done, total: list.length }),
    );
    setProgress(null);
    setResult({
      summary: summarizeUpload(
        list.length,
        failed.map((item) => ({ name: item.file.name, error: item.error })),
      ),
      failed,
    });
    setFiles([]);
    if (fileRef.current) fileRef.current.value = "";
    if (failed.length < list.length) router.refresh();
  }

  const fileInput = `${id}-ficheiros`;
  const count = files.length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <input
          id={fileInput}
          type="file"
          multiple
          accept="image/*"
          ref={fileRef}
          disabled={running}
          onChange={(event) => {
            setFiles([...(event.target.files ?? [])]);
            setResult(null);
          }}
          aria-describedby={`${fileInput}-escolha`}
          className="peer sr-only"
        />
        <label
          htmlFor={fileInput}
          className="inline-flex min-h-11 cursor-pointer items-center self-start border-2 border-ink bg-white px-4 font-medium peer-focus-visible:outline-3 peer-focus-visible:outline-accent"
        >
          Escolher fotografias
        </label>
        <p id={`${fileInput}-escolha`} className="text-sm text-muted">
          {count === 0
            ? "Nenhuma fotografia escolhida."
            : count === 1
              ? "1 fotografia escolhida."
              : `${count} fotografias escolhidas.`}
        </p>
      </div>
      <TextField
        label="Texto alternativo para estas fotografias"
        name="alt"
        id={`${id}-alt`}
        required
        maxLength={300}
        hint={ALT_HINT}
        error={altError ?? undefined}
        value={alt}
        onChange={(event) => setAlt(event.target.value)}
        disabled={running}
      />
      <p className="border-l-4 border-ink/30 bg-white px-4 py-2 text-sm">{MINORS_NOTICE}</p>
      <div>
        <button
          type="button"
          onClick={() => upload(files)}
          disabled={running || count === 0}
          className="min-h-11 bg-ink px-5 font-semibold text-white disabled:opacity-60"
        >
          {count === 0
            ? "Carregar fotografias"
            : count === 1
              ? "Carregar 1 fotografia"
              : `Carregar ${count} fotografias`}
        </button>
      </div>
      <div aria-live="polite" className="flex flex-col gap-2">
        {progress ? (
          <p className="font-medium">
            A carregar {progress.done + 1 > progress.total ? progress.total : progress.done + 1} de{" "}
            {progress.total}…
          </p>
        ) : null}
        {result ? (
          <div className="flex flex-col gap-2">
            <p className={result.failed.length ? "font-medium text-accent-ink" : "font-medium"}>
              {result.summary}
            </p>
            {result.failed.length ? (
              <>
                <ul className="list-disc pl-5 text-sm">
                  {result.failed.map((item, index) => (
                    <li key={index}>
                      <span className="font-medium break-all">{item.file.name}</span>: {item.error}
                    </li>
                  ))}
                </ul>
                <div>
                  <button
                    type="button"
                    onClick={() => upload(result.failed.map((item) => item.file))}
                    className="min-h-11 border-2 border-ink bg-white px-4 font-medium"
                  >
                    Tentar de novo
                  </button>
                </div>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
