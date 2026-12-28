"use client";

import { useEffect, useId, useState } from "react";
import type { DisplayStatus } from "@/lib/admin/status";
import { useReady } from "@/components/admin/use-ready";

const secondary =
  "min-h-11 flex-1 border-2 border-ink bg-white px-3 font-medium disabled:opacity-60 sm:flex-none sm:px-4";
const primary =
  "min-h-11 flex-1 bg-ink px-4 font-semibold text-white disabled:opacity-60 sm:flex-none sm:px-5";
const quiet = "min-h-11 px-1 font-medium underline underline-offset-4 disabled:opacity-60";

/**
 * Botões de gravação e publicação de um conteúdo. Cada botão envia o
 * formulário com `intent`; o servidor decide o estado (publicationPatch).
 * Ficam fixos no fundo do ecrã enquanto se escreve.
 */
export function PublishControls({
  state,
  pending,
  dirty,
  scheduleError,
  scheduleDefault,
}: {
  /** `null` para um conteúdo ainda não gravado. */
  state: DisplayStatus | null;
  pending: boolean;
  dirty: boolean;
  scheduleError?: string;
  scheduleDefault?: { date: string; time: string };
}) {
  const id = useId();
  const ready = useReady();
  const [scheduling, setScheduling] = useState(false);
  const live = state === "publicado" || state === "agendado";
  const showSchedule = scheduling || Boolean(scheduleError);

  // Aviso do browser ao sair com alterações por guardar.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <div className="sticky bottom-0 z-10 -mx-4 border-t border-ink/15 bg-white px-4 py-3 shadow-[0_-4px_12px_rgb(0_0_0/0.06)] sm:mx-0 sm:border sm:px-4">
      {showSchedule ? (
        <fieldset className="mb-3 flex flex-col gap-3 border-b border-ink/15 pb-3">
          <legend className="font-medium">Agendar publicação</legend>
          <div className="flex flex-wrap gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-data`}>Data</label>
              <input
                id={`${id}-data`}
                name="schedule_date"
                type="date"
                defaultValue={scheduleDefault?.date}
                aria-invalid={scheduleError ? true : undefined}
                aria-describedby={`${id}-aviso${scheduleError ? ` ${id}-erro` : ""}`}
                className="h-11 border border-ink/30 bg-white px-3 text-base"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-hora`}>Hora</label>
              <input
                id={`${id}-hora`}
                name="schedule_time"
                type="time"
                defaultValue={scheduleDefault?.time}
                className="h-11 border border-ink/30 bg-white px-3 text-base"
              />
            </div>
          </div>
          {scheduleError ? (
            <p id={`${id}-erro`} className="text-sm font-medium text-accent-ink">
              {scheduleError}
            </p>
          ) : null}
          <p id={`${id}-aviso`} className="text-sm text-muted">
            A fotografia de capa fica pública a partir de agora.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              name="intent"
              value="schedule"
              disabled={pending}
              className={primary}
            >
              Agendar
            </button>
            <button type="button" onClick={() => setScheduling(false)} className={quiet}>
              Cancelar
            </button>
          </div>
        </fieldset>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <button type="submit" name="intent" value="save" disabled={pending} className={secondary}>
          {live ? "Guardar alterações" : "Guardar rascunho"}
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
        <div className="flex w-full flex-wrap gap-x-5 sm:w-auto">
          {!showSchedule ? (
            <button
              type="button"
              onClick={() => setScheduling(true)}
              disabled={pending || !ready}
              className={quiet}
            >
              Agendar…
            </button>
          ) : null}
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
        </div>
        {pending ? (
          <span role="status" className="text-sm text-muted">
            A guardar…
          </span>
        ) : null}
      </div>
    </div>
  );
}
