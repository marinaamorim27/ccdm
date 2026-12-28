"use client";

import { useActionState, useState, type ComponentProps } from "react";
import { SelectField, TextArea, TextField } from "@/components/admin/form-fields";
import { PhotoPicker } from "@/components/admin/photo-picker";
import { PublishControls } from "@/components/admin/publish-controls";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import type { PhotoOption } from "@/lib/admin/media/options";
import { saveNews, type NewsFormState } from "@/lib/admin/news/actions";
import type { NewsValues } from "@/lib/admin/news/schema";
import type { DisplayStatus } from "@/lib/admin/status";
import type { RichTextDoc } from "@/lib/richtext/schema";
import { formKey } from "@/lib/admin/form-key";

export type NewsFormInitial = {
  id: string | null;
  values: NewsValues;
  body: RichTextDoc;
  cover: PhotoOption | null;
  display: DisplayStatus | null;
  /** Data de publicação já formatada, quando existe. */
  publishedLabel: string | null;
};

export function NewsForm(props: ComponentProps<typeof NewsFormFields>) {
  return <NewsFormFields key={formKey(props.initial)} {...props} />;
}

function NewsFormFields({
  initial,
  activities,
}: {
  initial: NewsFormInitial;
  activities: { value: string; label: string }[];
}) {
  const [state, action, pending] = useActionState<NewsFormState, FormData>(saveNews, {
    status: "idle",
  });
  const [dirty, setDirty] = useState(false);
  const markDirty = () => setDirty(true);
  const values = state.status === "idle" ? initial.values : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};

  return (
    <form action={action} onInput={markDirty} noValidate className="flex flex-col gap-6">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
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
      <SelectField
        label="Atividade"
        name="activity_id"
        defaultValue={values.activity_id}
        options={[{ value: "", label: "Nenhuma (notícia geral do CCDM)" }, ...activities]}
        hint="A notícia aparece nas notícias gerais e também na página desta atividade."
        error={errors.activity_id}
      />
      <TextArea
        label="Resumo"
        name="excerpt"
        rows={3}
        maxLength={300}
        defaultValue={values.excerpt}
        hint="Aparece nas listas de notícias. Até 300 caracteres."
        error={errors.excerpt}
      />
      <RichTextEditor name="body" initial={initial.body} error={errors.body} />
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
                Fica em /noticias/{values.slug || "…"}. Se ficar vazio, é criado a partir do título.
                {initial.display === "publicado"
                  ? " Mudar o endereço de uma notícia publicada quebra as ligações já partilhadas."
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
