"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { TextField } from "@/components/admin/form-fields";
import { finishUpload, requestUpload, type MediaFormState } from "@/lib/admin/media/actions";
import type { PhotoOption } from "@/lib/admin/media/options";
import { resizeForUpload } from "@/lib/admin/media/resize-client";
import { createClient } from "@/lib/supabase/client";

const ALT_HINT = "Descreva o que se vê, para quem não pode ver a imagem.";

/**
 * Carregar uma fotografia: escolher (ou tirar com a câmara), escrever o texto
 * alternativo e enviar. O ficheiro vai do browser diretamente para o bucket
 * privado; o servidor valida, limpa os metadados e acrescenta à biblioteca.
 */
export function PhotoUploader({
  onUploaded,
  refreshAfter = false,
}: {
  onUploaded?: (photo: PhotoOption) => void;
  refreshAfter?: boolean;
}) {
  const router = useRouter();
  const formId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [texts, setTexts] = useState({ alt: "", caption: "", credit: "" });
  const [state, setState] = useState<MediaFormState>({ status: "idle" });
  const [pending, startTransition] = useTransition();

  function choose(next: File | null) {
    if (preview) URL.revokeObjectURL(preview);
    setFile(next);
    setPreview(next ? URL.createObjectURL(next) : null);
    setState({ status: "idle" });
  }

  // Corre ao montar e sempre que a página volta a ficar visível (o Next mantém
  // montadas as páginas visitadas): o aviso de sucesso anterior desaparece.
  // Num telemóvel lento, a pessoa pode ter escolhido o ficheiro antes de a
  // página ficar interativa; nesse caso o evento perdeu-se e é lido aqui.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza com o regresso à página (Activity), não com dados
    setState((current) => (current.status === "ok" ? { status: "idle" } : current));
    const pending = fileRef.current?.files?.[0];
    if (pending) choose(pending);
    // Só ao montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fail = (message: string, field: "file" | "alt" = "file") =>
    setState({ status: "error", message, fieldErrors: { [field]: message } });

  // Sem <form> próprio: este carregador também aparece dentro do formulário
  // de uma notícia ou de um evento, e não se podem encaixar formulários.
  function submit() {
    if (!file) return fail("Escolha uma fotografia.");
    if (!texts.alt.trim()) return fail("Escreva o texto alternativo.", "alt");
    const fd = new FormData();
    fd.set("alt", texts.alt);
    fd.set("caption", texts.caption);
    fd.set("credit", texts.credit);

    startTransition(async () => {
      const blob = await resizeForUpload(file);
      const ticket = await requestUpload();
      if (!ticket.ok) return fail(ticket.error);
      const { error } = await createClient()
        .storage.from("media-private")
        .uploadToSignedUrl(ticket.path, ticket.token, blob, {
          contentType: blob.type || "image/jpeg",
        });
      if (error) return fail("Este ficheiro não foi aceite. Use uma fotografia JPEG, PNG ou WebP.");
      fd.set("path", ticket.path);
      const result = await finishUpload({ status: "idle" }, fd);
      setState(result);
      if (result.status === "ok") {
        if (fileRef.current) fileRef.current.value = "";
        if (preview) URL.revokeObjectURL(preview);
        setFile(null);
        setPreview(null);
        setTexts({ alt: "", caption: "", credit: "" });
        if (result.photo) onUploaded?.(result.photo);
        if (refreshAfter) router.refresh();
      }
    });
  }

  const errors = state.status === "error" ? state.fieldErrors : {};
  const fileInput = `${formId}-ficheiro`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        {/* O campo nativo fica escondido mas focável; a etiqueta faz de botão (o texto do
            botão nativo depende da língua do browser). */}
        <input
          id={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/*"
          ref={fileRef}
          form="nenhum"
          onChange={(event) => choose(event.target.files?.[0] ?? null)}
          aria-invalid={errors.file ? true : undefined}
          aria-describedby={`${fileInput}-nome${errors.file ? ` ${fileInput}-erro` : ""}`}
          className="peer sr-only"
        />
        <label
          htmlFor={fileInput}
          className="inline-flex min-h-11 cursor-pointer items-center self-start border-2 border-ink bg-white px-4 font-medium peer-focus-visible:outline-3 peer-focus-visible:outline-accent"
        >
          Escolher ou tirar fotografia
        </label>
        <p id={`${fileInput}-nome`} className="text-sm break-all text-muted">
          {file ? file.name : "Nenhuma fotografia escolhida."}
        </p>
        {errors.file ? (
          <p id={`${fileInput}-erro`} role="alert" className="text-sm font-medium text-accent-ink">
            {errors.file}
          </p>
        ) : null}
      </div>
      {preview ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- pré-visualização local (blob:), não passa pelo otimizador */}
          <img
            src={preview}
            alt=""
            className="max-h-60 w-auto max-w-full self-start border border-ink/15"
          />
          <TextField
            label="Texto alternativo"
            name="alt"
            id={`${formId}-alt`}
            required
            maxLength={300}
            hint={ALT_HINT}
            error={errors.alt}
            value={texts.alt}
            onChange={(e) => setTexts({ ...texts, alt: e.target.value })}
            form="nenhum"
          />
          <TextField
            label="Legenda"
            name="caption"
            id={`${formId}-legenda`}
            maxLength={500}
            error={errors.caption}
            value={texts.caption}
            onChange={(e) => setTexts({ ...texts, caption: e.target.value })}
            form="nenhum"
          />
          <TextField
            label="Crédito"
            name="credit"
            id={`${formId}-credito`}
            maxLength={150}
            error={errors.credit}
            value={texts.credit}
            onChange={(e) => setTexts({ ...texts, credit: e.target.value })}
            form="nenhum"
          />
        </>
      ) : null}
      {state.status === "ok" ? (
        <p role="status" className="font-medium">
          Fotografia carregada.
        </p>
      ) : null}
      {state.status === "error" && !errors.file && !errors.alt ? (
        <p role="alert" className="font-medium text-accent-ink">
          {state.message}
        </p>
      ) : null}
      <button
        type="button"
        onClick={submit}
        disabled={pending || !file}
        className="min-h-11 self-start bg-ink px-5 font-semibold text-white disabled:opacity-50"
      >
        {pending ? "A carregar…" : "Carregar"}
      </button>
    </div>
  );
}
