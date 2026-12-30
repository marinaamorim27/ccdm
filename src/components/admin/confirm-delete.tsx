"use client";

import { useActionState, useRef, type ReactNode } from "react";
import { useSaving } from "@/components/admin/saving";
import { useReady } from "@/components/admin/use-ready";

/** "saved": eliminado, ficando na mesma página (as outras ações mudam de página). */
export type DeleteState =
  { status: "idle" } | { status: "saved"; message: string } | { status: "error"; message: string };

/** Textos do botão e do diálogo, para ações que não eliminam (por exemplo, "Retirar"). */
export type ConfirmLabels = {
  trigger: string;
  /** Nome do botão para os leitores de ecrã, quando há vários iguais na página. */
  triggerAria?: string;
  heading: string;
  warning: string | null;
  confirm: string;
  pending: string;
};

/**
 * Botão "Eliminar" com confirmação. A ação no servidor volta a verificar a
 * permissão; se a recusar, a mensagem aparece dentro do diálogo.
 */
export function ConfirmDelete({
  title,
  id,
  action,
  details,
  fields = {},
  labels,
  dialogId,
}: {
  title: string;
  id: string;
  /** O que mais é apagado com este conteúdo, mostrado antes de confirmar. */
  details?: ReactNode;
  action: (previous: DeleteState, formData: FormData) => Promise<DeleteState>;
  /** Campos escondidos extra enviados com a confirmação. */
  fields?: Record<string, string>;
  labels?: ConfirmLabels;
  /**
   * Só o diálogo, com este id: o botão é um <OpenDialogButton> noutro ponto da
   * página (por exemplo, dentro de um formulário, onde não cabe outro).
   */
  dialogId?: string;
}) {
  const text: ConfirmLabels = labels ?? {
    trigger: "Eliminar",
    heading: `Eliminar «${title}»?`,
    warning: "Esta ação não se pode desfazer.",
    confirm: "Eliminar",
    pending: "A eliminar…",
  };
  const ready = useReady();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, formAction, pending] = useActionState(
    useSaving(action, () => dialogRef.current?.close()),
    { status: "idle" },
  );

  return (
    <>
      {dialogId ? null : (
        <button
          type="button"
          disabled={!ready}
          onClick={() => dialogRef.current?.showModal()}
          aria-label={text.triggerAria}
          className="min-h-11 px-4 font-medium text-accent-ink underline underline-offset-4"
        >
          {text.trigger}
        </button>
      )}
      <dialog
        ref={dialogRef}
        id={dialogId}
        aria-labelledby={`eliminar-${id}`}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] border-2 border-ink bg-white p-6 text-ink backdrop:bg-ink/50"
      >
        <h2 id={`eliminar-${id}`} className="text-lg font-semibold break-words">
          {text.heading}
        </h2>
        {text.warning ? <p className="mt-2">{text.warning}</p> : null}
        {details ? <div className="mt-3">{details}</div> : null}
        {state.status === "error" ? (
          <p role="alert" data-form-error className="mt-3 font-medium text-accent-ink">
            {state.message}
          </p>
        ) : null}
        <form action={formAction} className="mt-6 flex flex-wrap justify-end gap-3">
          <input type="hidden" name="id" value={id} />
          {Object.entries(fields).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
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
            {pending ? text.pending : text.confirm}
          </button>
        </form>
      </dialog>
    </>
  );
}

/** Abre o diálogo de um <ConfirmDelete dialogId>. */
export function OpenDialogButton({
  dialogId,
  children,
}: {
  dialogId: string;
  children: ReactNode;
}) {
  const ready = useReady();
  return (
    <button
      type="button"
      disabled={!ready}
      onClick={() => {
        const dialog = document.getElementById(dialogId);
        if (dialog instanceof HTMLDialogElement) dialog.showModal();
      }}
      className="min-h-11 font-medium text-accent-ink underline underline-offset-4"
    >
      {children}
    </button>
  );
}
