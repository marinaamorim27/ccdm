"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import {
  ConfirmDelete,
  OpenDialogButton,
  type DeleteState,
} from "@/components/admin/confirm-delete";
import { TextField } from "@/components/admin/form-fields";
import { StatusBadge } from "@/components/admin/status-badge";
import { useReady } from "@/components/admin/use-ready";
import { useUnsavedWarning } from "@/components/admin/use-unsaved-warning";
import type { DisplayStatus } from "@/lib/admin/status";

const secondary =
  "min-h-11 flex-1 border-2 border-ink bg-white px-4 font-medium disabled:opacity-60 lg:flex-none";
const primary =
  "min-h-11 flex-1 bg-ink px-5 font-semibold text-white disabled:opacity-60 lg:flex-none";
const quiet = "min-h-11 font-medium underline underline-offset-4 disabled:opacity-60";

export type EditorRemoval = {
  id: string;
  title: string;
  /** O que acontece ao eliminar, em poucas palavras. */
  note: string;
  action: (previous: DeleteState, formData: FormData) => Promise<DeleteState>;
};

/** Cartão branco da página de edição, com título opcional. */
export function EditorCard({ title, children }: { title?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section
      aria-labelledby={title ? id : undefined}
      className="flex flex-col gap-4 border border-ink/15 bg-white p-4"
    >
      {title ? (
        <h2 id={id} className="font-semibold">
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}

/**
 * Moldura das páginas de edição de conteúdos com publicação: barra com os
 * botões de gravar (em cima no computador, em baixo no telemóvel), o que se
 * escreve à esquerda, o que acompanha à direita e o que é raro em "Mais opções".
 *
 * Cada botão envia o formulário com `intent`; o servidor decide o estado
 * (publicationPatch) e volta a verificar a permissão.
 */
export function EditorFrame({
  action,
  id: contentId,
  back,
  heading,
  state,
  view,
  error,
  aside,
  children,
  more,
  moreSummary,
  moreError = false,
  publishedLabel,
  pending,
  dirty,
  onDirty,
  onSubmit,
  scheduleError,
  scheduleDefault,
  remove,
}: {
  action: (formData: FormData) => void;
  id: string | null;
  back: { href: string; label: string };
  heading: string;
  /** `null` para um conteúdo ainda não gravado. */
  state: DisplayStatus | null;
  /** Ligação para ver no site ou pré-visualizar. */
  view?: ReactNode;
  error: string | null;
  aside: ReactNode;
  children: ReactNode;
  more: ReactNode;
  /** O que está em "Mais opções" além de agendar, retirar e eliminar. */
  moreSummary: string;
  /** Há um erro num campo de "Mais opções": abre para se ver. */
  moreError?: boolean;
  publishedLabel: string | null;
  pending: boolean;
  dirty: boolean;
  onDirty: () => void;
  onSubmit?: () => void;
  scheduleError?: string;
  scheduleDefault: { date: string; time: string };
  remove?: EditorRemoval | null;
}) {
  const uid = useId();
  const ready = useReady();
  const [scheduling, setScheduling] = useState(false);
  const live = state === "publicado" || state === "agendado";
  const showSchedule = scheduling || Boolean(scheduleError);
  const dialogId = `${uid}-eliminar`;
  useUnsavedWarning(dirty);

  return (
    <>
      <form action={action} onInput={onDirty} onSubmit={onSubmit} noValidate>
        {contentId ? <input type="hidden" name="id" value={contentId} /> : null}
        <div className="z-20 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-ink/15 bg-white px-4 py-2 lg:sticky lg:top-0 lg:min-h-16 lg:flex-nowrap lg:px-8">
          <Link
            href={back.href}
            className="flex min-h-11 shrink-0 items-center underline underline-offset-4"
          >
            <span aria-hidden="true">‹&nbsp;</span>
            <span className="sr-only">Voltar: </span>
            {back.label}
          </Link>
          <h1
            title={heading}
            className="order-last w-full truncate pb-1 text-xl font-bold lg:order-none lg:w-auto lg:min-w-0 lg:pb-0"
          >
            {heading}
          </h1>
          {state ? <StatusBadge status={state} /> : null}
          {view ? <div className="ml-auto shrink-0">{view}</div> : null}
          <div
            className={`fixed inset-x-0 bottom-0 z-20 flex items-center gap-3 border-t border-ink/15 bg-white px-4 py-3 lg:static lg:shrink-0 lg:border-0 lg:p-0 ${
              view ? "" : "lg:ml-auto"
            }`}
          >
            {pending ? (
              <span role="status" className="text-sm text-muted">
                A guardar…
              </span>
            ) : null}
            <button
              type="submit"
              name="intent"
              value="save"
              disabled={pending}
              className={state === "publicado" ? primary : secondary}
            >
              {live ? "Guardar" : "Guardar rascunho"}
            </button>
            {state !== "publicado" ? (
              <button
                type="submit"
                name="intent"
                value="publish"
                disabled={pending}
                className={primary}
              >
                {state === "agendado" ? "Publicar já" : "Publicar"}
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex max-w-6xl flex-col gap-6 px-4 pt-6 pb-28 lg:px-8 lg:pb-10 [&_:is(input,select,textarea,summary,button)]:scroll-mt-20 [&_:is(input,select,textarea,summary,button)]:scroll-mb-20">
          {error ? (
            <p
              role="alert"
              className="border-l-4 border-accent bg-white px-4 py-3 font-medium text-accent-ink"
            >
              {error}
            </p>
          ) : null}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:grid-rows-[auto_1fr] lg:items-start">
            <div className="flex min-w-0 flex-col gap-6">{children}</div>
            <div className="flex min-w-0 flex-col gap-4 lg:row-span-2">{aside}</div>
            <details
              open={moreError || Boolean(scheduleError)}
              className="min-w-0 border border-ink/15 bg-white px-4 py-2 lg:col-start-1"
            >
              <summary className="min-h-11 cursor-pointer content-center">
                <span className="font-medium">Mais opções</span>{" "}
                <span className="text-sm text-muted">
                  {[
                    moreSummary,
                    "agendar",
                    live ? "retirar do site" : null,
                    remove ? "eliminar" : null,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </summary>
              <div className="mt-3 flex flex-col gap-5 pb-3">
                {more}
                {publishedLabel ? (
                  <p>
                    <span className="font-medium">Data de publicação:</span> {publishedLabel}
                  </p>
                ) : null}
                {showSchedule ? (
                  <fieldset className="flex flex-col gap-3 border-t border-ink/15 pt-4">
                    <legend className="sr-only">Agendar publicação</legend>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField
                        label="Publicar no dia"
                        name="schedule_date"
                        type="date"
                        required
                        defaultValue={scheduleDefault.date}
                        error={scheduleError}
                      />
                      <TextField
                        label="Publicar à hora"
                        name="schedule_time"
                        type="time"
                        required
                        defaultValue={scheduleDefault.time}
                      />
                    </div>
                    <p className="text-sm text-muted">
                      A fotografia de capa fica pública a partir de agora.
                    </p>
                    <div className="flex flex-wrap gap-4">
                      <button
                        type="submit"
                        name="intent"
                        value="schedule"
                        disabled={pending}
                        className="min-h-11 bg-ink px-5 font-semibold text-white disabled:opacity-60"
                      >
                        Agendar
                      </button>
                      <button type="button" onClick={() => setScheduling(false)} className={quiet}>
                        Cancelar
                      </button>
                    </div>
                  </fieldset>
                ) : null}
                <div className="flex flex-wrap gap-x-6 gap-y-1 border-t border-ink/15 pt-3">
                  {showSchedule ? null : (
                    <button
                      type="button"
                      onClick={() => setScheduling(true)}
                      disabled={pending || !ready}
                      className={quiet}
                    >
                      Agendar…
                    </button>
                  )}
                  {live ? (
                    <button
                      type="submit"
                      name="intent"
                      value="unpublish"
                      disabled={pending}
                      className={quiet}
                    >
                      Retirar do site
                    </button>
                  ) : null}
                  {remove ? (
                    <OpenDialogButton dialogId={dialogId}>Eliminar</OpenDialogButton>
                  ) : null}
                </div>
                {remove ? <p className="text-sm text-muted">Eliminar: {remove.note}</p> : null}
              </div>
            </details>
          </div>
        </div>
      </form>
      {/* Fora do formulário: o diálogo tem o seu, e não se podem encaixar. */}
      {remove ? (
        <ConfirmDelete
          dialogId={dialogId}
          title={remove.title}
          id={remove.id}
          action={remove.action}
        />
      ) : null}
    </>
  );
}

/** Ligação para a página pública de um conteúdo publicado. */
export function PublicLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex min-h-11 items-center underline underline-offset-4"
    >
      Ver no site<span className="sr-only"> (abre num novo separador)</span>
    </a>
  );
}
