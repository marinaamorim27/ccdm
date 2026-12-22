"use client";

import { useActionState, useRef, type ReactNode } from "react";

export type DeleteState = { status: "idle" } | { status: "error"; message: string };

/**
 * Botão "Eliminar" com confirmação. A ação no servidor volta a verificar a
 * permissão; se a recusar, a mensagem aparece dentro do diálogo.
 */
export function ConfirmDelete({
  title,
  id,
  action,
  details,
}: {
  title: string;
  id: string;
  /** O que mais é apagado com este conteúdo, mostrado antes de confirmar. */
  details?: ReactNode;
  action: (previous: DeleteState, formData: FormData) => Promise<DeleteState>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, formAction, pending] = useActionState(action, { status: "idle" });

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="min-h-11 px-4 font-medium text-accent-ink underline underline-offset-4"
      >
        Eliminar
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={`eliminar-${id}`}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] border-2 border-ink bg-white p-6 text-ink backdrop:bg-ink/50"
      >
        <h2 id={`eliminar-${id}`} className="text-lg font-semibold break-words">
          Eliminar «{title}»?
        </h2>
        <p className="mt-2">Esta ação não se pode desfazer.</p>
        {details ? <div className="mt-3">{details}</div> : null}
        {state.status === "error" ? (
          <p role="alert" data-form-error className="mt-3 font-medium text-accent-ink">
            {state.message}
          </p>
        ) : null}
        <form action={formAction} className="mt-6 flex flex-wrap justify-end gap-3">
          <input type="hidden" name="id" value={id} />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 border-2 border-ink px-5 font-medium"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={pending}
            className="min-h-11 bg-accent-ink px-5 font-semibold text-white disabled:opacity-60"
          >
            {pending ? "A eliminar…" : "Eliminar"}
          </button>
        </form>
      </dialog>
    </>
  );
}
