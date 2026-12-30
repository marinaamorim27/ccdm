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
  /** O que mais é apagado, mostrado antes de confirmar. */
  details?: ReactNode;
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
 * Moldura das páginas de edição: barra com os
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
  publishable = true,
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
  notice,
  readOnly = false,
  tabs,
  detached,
}: {
  action: (formData: FormData) => void;
  id: string | null;
  back: { href: string; label: string };
  heading: string;
  /** `null` para um conteúdo ainda não gravado ou que não se publica. */
  state: DisplayStatus | null;
  /** Falso para o que só se guarda (pessoas, locais, fotografias): um botão, sem estados. */
  publishable?: boolean;
  /** Ligação para ver no site ou pré-visualizar. */
  view?: ReactNode;
  error: string | null;
  aside?: ReactNode;
  children: ReactNode;
  more?: ReactNode;
  /** O que está em "Mais opções" além de agendar, retirar e eliminar. */
  moreSummary?: string;
  /** Há um erro num campo de "Mais opções": abre para se ver. */
  moreError?: boolean;
  publishedLabel?: string | null;
  pending: boolean;
  dirty: boolean;
  onDirty: () => void;
  onSubmit?: () => void;
  scheduleError?: string;
  /** Sem isto não se pode agendar (os resultados não têm data de publicação). */
  scheduleDefault?: { date: string; time: string };
  remove?: EditorRemoval | null;
  /** Aviso no topo (por exemplo, "Galeria criada"). */
  notice?: ReactNode;
  /** Quem só pode ver: campos desativados e sem botões. O servidor recusa na mesma. */
  readOnly?: boolean;
  /** Separadores por baixo da barra; o formulário é um dos painéis. */
  tabs?: { list: ReactNode; active: boolean; panelId: string; tabId: string };
  /**
   * Quando `children` tem formulários seus (as fotografias de uma galeria), o
   * <form> fica só com a barra e cada campo liga-se a ele com `form={formId}`.
   */
  detached?: { formId: string };
}) {
  const uid = useId();
  const ready = useReady();
  const [scheduling, setScheduling] = useState(false);
  const live = state === "publicado" || state === "agendado";
  const showSchedule = scheduling || Boolean(scheduleError);
  const dialogId = `${uid}-eliminar`;
  const formId = detached?.formId ?? `${uid}-formulario`;
  const showForm = tabs?.active ?? true;
  const canSchedule = publishable && scheduleDefault !== undefined && !readOnly;
  const canUnpublish = live && !readOnly;
  const hasMore = Boolean(more || publishedLabel || canSchedule || canUnpublish || remove);
  useUnsavedWarning(dirty);

  const bar = (
    <div className="z-20 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-ink/15 bg-white px-4 py-2 lg:sticky lg:top-14 lg:min-h-16 lg:flex-nowrap lg:px-8">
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
      {showForm && !readOnly ? (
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
            className={!publishable || state === "publicado" ? primary : secondary}
          >
            {!publishable || live ? "Guardar" : "Guardar rascunho"}
          </button>
          {publishable && state !== "publicado" ? (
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
      ) : null}
    </div>
  );
  const body = (
    <div
      role={tabs ? "tabpanel" : undefined}
      id={tabs?.panelId}
      aria-labelledby={tabs?.tabId}
      className={`${showForm ? "flex" : "hidden"} max-w-6xl flex-col gap-6 px-4 pt-6 pb-28 lg:px-8 lg:pb-10 [&_:is(input,select,textarea,summary,button)]:scroll-mt-20 [&_:is(input,select,textarea,summary,button)]:scroll-mb-20`}
    >
      {notice}
      {error ? (
        <p
          role="alert"
          className="border-l-4 border-accent bg-white px-4 py-3 font-medium text-accent-ink"
        >
          {error}
        </p>
      ) : null}
      <fieldset
        disabled={readOnly}
        className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:grid-rows-[auto_1fr] lg:items-start"
      >
        <div className="flex min-w-0 flex-col gap-6">{children}</div>
        <div className="flex min-w-0 flex-col gap-4 lg:row-span-2">{aside}</div>
        {hasMore ? (
          <details
            open={moreError || Boolean(scheduleError)}
            className="min-w-0 border border-ink/15 bg-white px-4 py-2 lg:col-start-1"
          >
            <summary className="min-h-11 cursor-pointer content-center">
              <span className="font-medium">Mais opções</span>{" "}
              <span className="text-sm text-muted">
                {[
                  moreSummary,
                  canSchedule ? "agendar" : null,
                  canUnpublish ? "retirar do site" : null,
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
              {readOnly ? null : (
                <>
                  {canSchedule && showSchedule ? (
                    <fieldset className="flex flex-col gap-3 border-t border-ink/15 pt-4">
                      <legend className="sr-only">Agendar publicação</legend>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <TextField
                          label="Publicar no dia"
                          form={formId}
                          name="schedule_date"
                          type="date"
                          required
                          defaultValue={scheduleDefault?.date}
                          error={scheduleError}
                        />
                        <TextField
                          label="Publicar à hora"
                          form={formId}
                          name="schedule_time"
                          type="time"
                          required
                          defaultValue={scheduleDefault?.time}
                        />
                      </div>
                      <p className="text-sm text-muted">
                        A fotografia de capa fica pública a partir de agora.
                      </p>
                      <div className="flex flex-wrap gap-4">
                        <button
                          form={formId}
                          type="submit"
                          name="intent"
                          value="schedule"
                          disabled={pending}
                          className="min-h-11 bg-ink px-5 font-semibold text-white disabled:opacity-60"
                        >
                          Agendar
                        </button>
                        <button
                          type="button"
                          onClick={() => setScheduling(false)}
                          className={quiet}
                        >
                          Cancelar
                        </button>
                      </div>
                    </fieldset>
                  ) : null}
                  <div className="flex flex-wrap gap-x-6 gap-y-1 border-t border-ink/15 pt-3">
                    {showSchedule || !canSchedule ? null : (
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
                        form={formId}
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
                </>
              )}
              {remove ? <p className="text-sm text-muted">Eliminar: {remove.note}</p> : null}
            </div>
          </details>
        ) : null}
      </fieldset>
    </div>
  );
  return (
    <>
      {detached ? (
        <div>
          {/* "contents" deixa a barra acompanhar a página toda, e não só o formulário. */}
          <form id={formId} action={action} onInput={onDirty} noValidate className="contents">
            {contentId ? <input type="hidden" name="id" value={contentId} /> : null}
            {bar}
          </form>
          <div
            onInput={(event) => {
              // Só contam os campos deste formulário, e não os das fotografias.
              const field = event.target as HTMLInputElement;
              if (field.form?.id === formId) onDirty();
            }}
          >
            {body}
          </div>
        </div>
      ) : (
        <form
          id={formId}
          action={action}
          onInput={onDirty}
          onSubmit={onSubmit}
          noValidate
          // Com separadores, a barra acompanha todos os painéis, e não só o formulário.
          className={tabs ? "contents" : undefined}
        >
          {contentId ? <input type="hidden" name="id" value={contentId} /> : null}
          {bar}
          {tabs?.list}
          {body}
        </form>
      )}
      {/* Fora do formulário: o diálogo tem o seu, e não se podem encaixar. */}
      {remove ? (
        <ConfirmDelete
          dialogId={dialogId}
          title={remove.title}
          id={remove.id}
          action={remove.action}
          details={remove.details}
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
