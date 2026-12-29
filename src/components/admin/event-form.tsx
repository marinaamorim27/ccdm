"use client";

import { useActionState, useState, type ComponentProps } from "react";
import { CheckboxField, SelectField, TextArea, TextField } from "@/components/admin/form-fields";
import { EditorCard, EditorFrame, PublicLink } from "@/components/admin/editor-frame";
import { PhotoPicker } from "@/components/admin/photo-picker";
import { PreviewLink } from "@/components/admin/preview-link";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { deleteEvent, saveEvent, type EventFormState } from "@/lib/admin/events/actions";
import type { EventValues } from "@/lib/admin/events/schema";
import type { PhotoOption } from "@/lib/admin/media/options";
import type { DisplayStatus } from "@/lib/admin/status";
import type { RichTextDoc } from "@/lib/richtext/schema";
import { formKey } from "@/lib/admin/form-key";
import { useReady } from "@/components/admin/use-ready";

export type EventFormInitial = {
  id: string | null;
  values: EventValues;
  body: RichTextDoc;
  cover: PhotoOption | null;
  display: DisplayStatus | null;
  publishedLabel: string | null;
  /** Só mostra "Eliminar"; quem decide é o servidor. */
  canDelete: boolean;
};

/** Escolha "Outro local" na lista: o nome escreve-se no campo a seguir. */
const OTHER_PLACE = "outro";

type Option = { value: string; label: string };

export function EventForm(props: ComponentProps<typeof EventFormFields>) {
  return <EventFormFields key={formKey(props.initial)} {...props} />;
}

function EventFormFields({
  initial,
  activities,
  locations,
}: {
  initial: EventFormInitial;
  activities: Option[];
  locations: Option[];
}) {
  const [state, action, pending] = useActionState<EventFormState, FormData>(saveEvent, {
    status: "idle",
  });
  const [dirty, setDirty] = useState(false);
  const markDirty = () => setDirty(true);
  const values = state.status === "idle" ? initial.values : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  // Mostrar ou esconder as horas; o valor enviado é o da caixa.
  const [allDay, setAllDay] = useState(values.all_day === "on");
  const ready = useReady();
  // O fim e o dia inteiro são raros: só ficam à vista a pedido ou se já houver valores.
  const { end_date, end_time, all_day, location_id, location_note } = initial.values;
  const [moreTime, setMoreTime] = useState(Boolean(end_date || end_time || all_day));
  const [place, setPlace] = useState(location_id || (location_note ? OTHER_PLACE : ""));
  // O React repõe o formulário depois de o enviar: a lista volta à escolha enviada.
  const [sentPlace, setSentPlace] = useState(place);
  // Dados antigos podem ter local da lista e local escrito: mostram-se os dois.
  const hasBothPlaces = Boolean(location_id && location_note);

  return (
    <EditorFrame
      action={action}
      id={initial.id}
      back={{ href: "/admin/eventos", label: "Eventos" }}
      heading={initial.id ? initial.values.title : "Novo evento"}
      state={initial.display}
      view={
        !initial.id ? null : initial.display === "publicado" ? (
          <PublicLink href={`/agenda/${initial.values.slug}`} />
        ) : (
          <PreviewLink kind="evento" id={initial.id} />
        )
      }
      error={state.status === "error" ? state.message : null}
      pending={pending}
      dirty={dirty}
      onDirty={markDirty}
      onSubmit={() => setSentPlace(place)}
      scheduleError={errors.schedule_date}
      scheduleDefault={{ date: values.schedule_date, time: values.schedule_time }}
      publishedLabel={initial.publishedLabel}
      moreError={Boolean(errors.slug || errors.excerpt)}
      moreSummary="Resumo, endereço"
      remove={
        initial.id && initial.canDelete
          ? {
              id: initial.id,
              title: initial.values.title,
              note: "o evento sai do site e do painel.",
              action: deleteEvent,
            }
          : null
      }
      aside={
        <>
          <EditorCard>
            <PhotoPicker name="cover_media_id" initial={initial.cover} onChange={markDirty} wide />
            {errors.cover_media_id ? (
              <p className="text-sm font-medium text-accent-ink">{errors.cover_media_id}</p>
            ) : null}
          </EditorCard>
          <EditorCard>
            <SelectField
              label="Atividade"
              name="activity_id"
              defaultValue={values.activity_id}
              options={[{ value: "", label: "Nenhuma (evento geral)" }, ...activities]}
              hint="O evento aparece na agenda geral e também na agenda desta atividade."
              error={errors.activity_id}
            />
          </EditorCard>
          <EditorCard>
            <CheckboxField
              label="Mostrar em destaque na página inicial"
              name="is_featured"
              defaultChecked={values.is_featured === "on"}
              hint="Abre a página inicial até o evento terminar. Só pode haver um: substitui o que lá estiver. Sem nenhum escolhido, aparece o próximo evento da agenda."
            />
          </EditorCard>
        </>
      }
      more={
        <>
          <TextArea
            label="Resumo"
            name="excerpt"
            rows={3}
            maxLength={300}
            defaultValue={values.excerpt}
            hint="Aparece na agenda. Até 300 caracteres."
            error={errors.excerpt}
          />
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
        </>
      }
    >
      <TextField
        label="Título"
        name="title"
        required
        maxLength={200}
        defaultValue={values.title}
        error={errors.title}
      />
      <EditorCard title="Quando e onde">
        <div className="grid grid-cols-2 gap-4">
          <TextField
            label="Data"
            name="start_date"
            type="date"
            required
            defaultValue={values.start_date}
            error={errors.start_date}
          />
          {allDay ? null : (
            <TextField
              label="Hora"
              name="start_time"
              type="time"
              required
              defaultValue={values.start_time}
              error={errors.start_time}
            />
          )}
        </div>
        {moreTime ? (
          <>
            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="Data de fim"
                name="end_date"
                type="date"
                defaultValue={values.end_date}
                error={errors.end_date}
                hint="Para vários dias."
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
            <CheckboxField
              label="Dia inteiro (sem hora marcada)"
              name="all_day"
              defaultChecked={values.all_day === "on"}
              onChange={(event) => setAllDay(event.currentTarget.checked)}
            />
          </>
        ) : (
          <button
            type="button"
            disabled={!ready}
            onClick={() => setMoreTime(true)}
            className="min-h-11 self-start text-left underline underline-offset-4"
          >
            + Hora de fim, vários dias ou dia inteiro
          </button>
        )}
        <SelectField
          label="Local"
          name="place"
          defaultValue={sentPlace}
          onChange={(event) => setPlace(event.currentTarget.value)}
          options={[
            { value: "", label: "Sem local" },
            ...locations,
            { value: OTHER_PLACE, label: "Outro local (escrever)" },
          ]}
          error={errors.location_id}
        />
        <input type="hidden" name="location_id" value={place === OTHER_PLACE ? "" : place} />
        {place === OTHER_PLACE || hasBothPlaces ? (
          <TextField
            label="Nome do local"
            name="location_note"
            maxLength={200}
            defaultValue={values.location_note}
            error={errors.location_note}
          />
        ) : null}
      </EditorCard>
      <RichTextEditor name="body" initial={initial.body} error={errors.body} />
    </EditorFrame>
  );
}
