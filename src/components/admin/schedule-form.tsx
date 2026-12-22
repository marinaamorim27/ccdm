"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { SelectField, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { saveSchedule, type ScheduleFormState } from "@/lib/admin/schedules/actions";
import type { ScheduleValues } from "@/lib/admin/schedules/schema";
import type { ContentStatus } from "@/lib/admin/status";

type Option = { value: string; label: string };

const primary = "min-h-11 bg-ink px-5 font-semibold text-white disabled:opacity-60";
const secondary = "min-h-11 border-2 border-ink bg-white px-4 font-medium disabled:opacity-60";

export function ScheduleForm({
  id,
  activityId,
  initial,
  status,
  weekdays,
  teams,
  locations,
  idPrefix,
}: {
  id: string | null;
  activityId: string;
  initial: ScheduleValues;
  /** Estado atual (null para um horário novo). */
  status: ContentStatus | null;
  weekdays: Option[];
  teams: Option[];
  locations: Option[];
  idPrefix: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ScheduleFormState, FormData>(saveSchedule, {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  useEffect(() => {
    if (state.status === "saved") router.refresh();
  }, [state, router]);
  const field = (name: string) => `${idPrefix}-${name}`;
  const live = status === "published";

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <input type="hidden" name="activity_id" value={activityId} />
      <FormMessages
        saved={state.status === "saved" ? state.message : null}
        error={state.status === "error" ? state.message : null}
      />
      <SelectField
        label="Dia da semana"
        name="weekday"
        id={field("dia")}
        required
        defaultValue={values.weekday}
        options={[{ value: "", label: "Escolha…" }, ...weekdays]}
        error={errors.weekday}
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          label="Início"
          name="start_time"
          id={field("inicio")}
          type="time"
          required
          defaultValue={values.start_time}
          error={errors.start_time}
        />
        <TextField
          label="Fim"
          name="end_time"
          id={field("fim")}
          type="time"
          required
          defaultValue={values.end_time}
          error={errors.end_time}
        />
      </div>
      <SelectField
        label="Equipa"
        name="team_id"
        id={field("equipa")}
        defaultValue={values.team_id}
        options={[{ value: "", label: "Toda a atividade" }, ...teams]}
        error={errors.team_id}
      />
      <SelectField
        label="Local"
        name="location_id"
        id={field("local")}
        defaultValue={values.location_id}
        options={[{ value: "", label: "O local habitual da atividade" }, ...locations]}
        error={errors.location_id}
      />
      <TextField
        label="Notas"
        name="notes"
        id={field("notas")}
        maxLength={300}
        defaultValue={values.notes}
        error={errors.notes}
        hint="Por exemplo, «Só em semanas de aulas»."
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          label="A partir de"
          name="valid_from"
          id={field("de")}
          type="date"
          defaultValue={values.valid_from}
          error={errors.valid_from}
        />
        <TextField
          label="Válido até"
          name="valid_until"
          id={field("ate")}
          type="date"
          defaultValue={values.valid_until}
          error={errors.valid_until}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        {live ? (
          <>
            <button type="submit" name="intent" value="save" disabled={pending} className={primary}>
              Guardar alterações
            </button>
            <button
              type="submit"
              name="intent"
              value="unpublish"
              disabled={pending}
              className={secondary}
            >
              Retirar do site
            </button>
          </>
        ) : (
          <>
            <button
              type="submit"
              name="intent"
              value="publish"
              disabled={pending}
              className={primary}
            >
              Publicar
            </button>
            <button
              type="submit"
              name="intent"
              value="save"
              disabled={pending}
              className={secondary}
            >
              Guardar rascunho
            </button>
          </>
        )}
      </div>
    </form>
  );
}
