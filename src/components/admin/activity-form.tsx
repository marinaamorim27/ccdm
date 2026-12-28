"use client";

import { useActionState, useState, type ComponentProps } from "react";
import { SelectField, TextArea, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { PhotoPicker } from "@/components/admin/photo-picker";
import { PublishControls } from "@/components/admin/publish-controls";
import { RadioCards } from "@/components/admin/radio-cards";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { useSaving } from "@/components/admin/saving";
import { saveActivity, type ActivityFormState } from "@/lib/admin/activities/actions";
import { OPERATING_OPTIONS, type ActivityValues } from "@/lib/admin/activities/schema";
import type { PhotoOption } from "@/lib/admin/media/options";
import type { DisplayStatus } from "@/lib/admin/status";
import type { RichTextDoc } from "@/lib/richtext/schema";
import { CATEGORY_LABEL } from "@/lib/site";
import { formKey } from "@/lib/admin/form-key";

export type ActivityFormInitial = {
  id: string | null;
  values: ActivityValues;
  body: RichTextDoc;
  cover: PhotoOption | null;
  display: DisplayStatus | null;
  publishedLabel: string | null;
};

const CATEGORY_OPTIONS = (["desporto", "cultura", "outro"] as const).map((value) => ({
  value,
  label: CATEGORY_LABEL[value],
}));

export function ActivityForm(
  props: Omit<ComponentProps<typeof ActivityFormFields>, "dirty" | "setDirty">,
) {
  const [dirty, setDirty] = useState(false);
  // Dados gravados mais recentes só entram no formulário se não houver nada por guardar.
  const latest = formKey(props.initial);
  const [shown, setShown] = useState(latest);
  if (latest !== shown && !dirty) setShown(latest);
  return <ActivityFormFields key={shown} {...props} dirty={dirty} setDirty={setDirty} />;
}

function ActivityFormFields({
  initial,
  locations,
  canEdit,
  dirty,
  setDirty,
}: {
  initial: ActivityFormInitial;
  locations: { value: string; label: string }[];
  /** Falso para quem só pode ver (o editor): campos desativados e sem gravação. */
  canEdit: boolean;
  /** Há alterações por guardar? */
  dirty: boolean;
  setDirty: (dirty: boolean) => void;
}) {
  const [state, action, pending] = useActionState<ActivityFormState, FormData>(
    useSaving(saveActivity, () => setDirty(false)),
    { status: "idle" },
  );
  const markDirty = () => setDirty(true);
  const values = state.status === "idle" ? initial.values : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};

  return (
    <form action={action} onInput={markDirty} noValidate className="flex flex-col gap-6">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <FormMessages error={state.status === "error" ? state.message : null} />
      {canEdit ? null : (
        <p className="border-l-4 border-ink/40 bg-white px-4 py-3">
          Só a Direção altera os dados da atividade.
        </p>
      )}
      <fieldset disabled={!canEdit} className="flex min-w-0 flex-col gap-6">
        <TextField
          label="Nome"
          name="name"
          required
          maxLength={120}
          defaultValue={values.name}
          error={errors.name}
        />
        <SelectField
          label="Categoria"
          name="category"
          required
          defaultValue={values.category}
          options={[{ value: "", label: "Escolha…" }, ...CATEGORY_OPTIONS]}
          error={errors.category}
        />
        <RadioCards
          key={`estado-${values.operating_status}`}
          name="operating_status"
          legend="Estado de funcionamento"
          options={OPERATING_OPTIONS}
          defaultValue={values.operating_status}
          error={errors.operating_status}
          onChange={markDirty}
        />
        <TextArea
          label="Resumo"
          name="summary"
          rows={3}
          maxLength={300}
          defaultValue={values.summary}
          hint="Aparece na lista de atividades. Até 300 caracteres."
          error={errors.summary}
        />
        <RichTextEditor
          name="body"
          initial={initial.body}
          error={errors.body}
          readOnly={!canEdit}
        />
        <SelectField
          label="Local habitual"
          name="location_id"
          defaultValue={values.location_id}
          options={[{ value: "", label: "Nenhum" }, ...locations]}
          error={errors.location_id}
        />
        <PhotoPicker name="cover_media_id" initial={initial.cover} onChange={markDirty} />
        {errors.cover_media_id ? (
          <p className="text-sm font-medium text-accent-ink">{errors.cover_media_id}</p>
        ) : null}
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
                  Fica em /atividades/{values.slug || "…"}. Se ficar vazio, é criado a partir do
                  nome.
                  {initial.display === "publicado"
                    ? " Mudar o endereço de uma atividade publicada quebra as ligações já partilhadas."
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
      </fieldset>
      {canEdit ? (
        <PublishControls
          state={initial.display}
          pending={pending}
          dirty={dirty}
          scheduleError={errors.schedule_date}
          scheduleDefault={{ date: values.schedule_date, time: values.schedule_time }}
        />
      ) : null}
    </form>
  );
}
