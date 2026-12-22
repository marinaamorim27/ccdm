"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { CheckboxField, SelectField, TextArea, TextField } from "@/components/admin/form-fields";
import { PhotoPicker } from "@/components/admin/photo-picker";
import { PublishControls } from "@/components/admin/publish-controls";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { saveEvent, type EventFormState } from "@/lib/admin/events/actions";
import type { EventValues } from "@/lib/admin/events/schema";
import type { PhotoOption } from "@/lib/admin/media/options";
import type { DisplayStatus } from "@/lib/admin/status";
import type { RichTextDoc } from "@/lib/richtext/schema";

export type EventFormInitial = {
  id: string | null;
  values: EventValues;
  body: RichTextDoc;
  cover: PhotoOption | null;
  display: DisplayStatus | null;
  publishedLabel: string | null;
};

type Option = { value: string; label: string };

export function EventForm({
  initial,
  activities,
  locations,
  savedMessage,
}: {
  initial: EventFormInitial;
  activities: Option[];
  locations: Option[];
  savedMessage?: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<EventFormState, FormData>(saveEvent, {
    status: "idle",
  });
  const [editedAt, setEditedAt] = useState<EventFormState | null>(null);
  const dirty = editedAt !== null && (editedAt === state || state.status === "error");
  const markDirty = () => setEditedAt(state);
  const values = state.status === "idle" ? initial.values : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  const message =
    state.status === "saved" ? state.message : state.status === "idle" ? savedMessage : null;
  // Mostrar ou esconder as horas; o valor enviado é o da caixa.
  const [allDay, setAllDay] = useState(values.all_day === "on");

  useEffect(() => {
    if (state.status === "saved") router.refresh();
  }, [state, router]);

  return (
    <form action={action} onInput={markDirty} noValidate className="flex flex-col gap-6">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      {message ? (
        <p role="status" className="border-l-4 border-ink bg-white px-4 py-3 font-medium">
          {message}.
        </p>
      ) : null}
      {state.status === "error" ? (
        <p
          role="alert"
          className="border-l-4 border-accent bg-white px-4 py-3 font-medium text-accent-ink"
        >
          {state.message}
        </p>
      ) : null}
      <TextField
        label="Título"
        name="title"
        required
        maxLength={200}
        defaultValue={values.title}
        error={errors.title}
      />

      <fieldset className="flex flex-col gap-4 border border-ink/15 bg-white p-4">
        <legend className="px-1 font-semibold">Quando</legend>
        <CheckboxField
          label="Dia inteiro (sem hora marcada)"
          name="all_day"
          defaultChecked={values.all_day === "on"}
          onChange={(event) => setAllDay(event.currentTarget.checked)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Data de início"
            name="start_date"
            type="date"
            required
            defaultValue={values.start_date}
            error={errors.start_date}
          />
          {allDay ? null : (
            <TextField
              label="Hora de início"
              name="start_time"
              type="time"
              required
              defaultValue={values.start_time}
              error={errors.start_time}
            />
          )}
          <TextField
            label="Data de fim"
            name="end_date"
            type="date"
            defaultValue={values.end_date}
            error={errors.end_date}
            hint="Para eventos de vários dias."
          />
          {allDay ? null : (
            <TextField
              label="Hora de fim"
              name="end_time"
              type="time"
              defaultValue={values.end_time}
              error={errors.end_time}
            />
          )}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4 border border-ink/15 bg-white p-4">
        <legend className="px-1 font-semibold">Onde</legend>
        <SelectField
          label="Local"
          name="location_id"
          defaultValue={values.location_id}
          options={[{ value: "", label: "Nenhum da lista" }, ...locations]}
          error={errors.location_id}
        />
        <TextField
          label="Ou escreva o local"
          name="location_note"
          maxLength={200}
          defaultValue={values.location_note}
          hint="Por exemplo, para um local que não está na lista."
          error={errors.location_note}
        />
      </fieldset>

      <TextArea
        label="Resumo"
        name="excerpt"
        rows={3}
        maxLength={300}
        defaultValue={values.excerpt}
        hint="Aparece na agenda. Até 300 caracteres."
        error={errors.excerpt}
      />
      <RichTextEditor name="body" initial={initial.body} error={errors.body} />
      <PhotoPicker name="cover_media_id" initial={initial.cover} onChange={markDirty} />
      {errors.cover_media_id ? (
        <p className="text-sm font-medium text-accent-ink">{errors.cover_media_id}</p>
      ) : null}
      <SelectField
        label="Atividade"
        name="activity_id"
        defaultValue={values.activity_id}
        options={[{ value: "", label: "Nenhuma" }, ...activities]}
        hint="O evento aparece também na página da atividade."
        error={errors.activity_id}
      />
      <details open={Boolean(errors.slug)} className="border border-ink/15 bg-white px-4 py-3">
        <summary className="min-h-11 cursor-pointer content-center font-medium">
          Mais opções
        </summary>
        <div className="mt-3 flex flex-col gap-4">
          <TextField
            label="Endereço"
            name="slug"
            maxLength={120}
            defaultValue={values.slug}
            error={errors.slug}
            hint={
              <>
                Fica em /agenda/{values.slug || "…"}. Se ficar vazio, é criado a partir do título.
                {initial.display === "publicado"
                  ? " Mudar o endereço de um evento publicado quebra as ligações já partilhadas."
                  : null}
              </>
            }
          />
          {initial.publishedLabel ? (
            <p>
              <span className="font-medium">Data de publicação:</span> {initial.publishedLabel}
            </p>
          ) : null}
        </div>
      </details>
      <PublishControls
        state={initial.display}
        pending={pending}
        dirty={dirty}
        scheduleError={errors.schedule_date}
        scheduleDefault={{ date: values.schedule_date, time: values.schedule_time }}
      />
    </form>
  );
}
