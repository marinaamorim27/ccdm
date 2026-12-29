"use client";

import { useActionState, useState, type ComponentProps } from "react";
import { SelectField, TextArea, TextField } from "@/components/admin/form-fields";
import { EditorCard, EditorFrame, PublicLink } from "@/components/admin/editor-frame";
import { PhotoPicker } from "@/components/admin/photo-picker";
import { PreviewLink } from "@/components/admin/preview-link";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import type { PhotoOption } from "@/lib/admin/media/options";
import { deleteNews, saveNews, type NewsFormState } from "@/lib/admin/news/actions";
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
  /** Só mostra "Eliminar"; quem decide é o servidor. */
  canDelete: boolean;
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
    <EditorFrame
      action={action}
      id={initial.id}
      back={{ href: "/admin/noticias", label: "Notícias" }}
      heading={initial.id ? initial.values.title : "Nova notícia"}
      state={initial.display}
      view={
        !initial.id ? null : initial.display === "publicado" ? (
          <PublicLink href={`/noticias/${initial.values.slug}`} />
        ) : (
          <PreviewLink kind="noticia" id={initial.id} />
        )
      }
      error={state.status === "error" ? state.message : null}
      pending={pending}
      dirty={dirty}
      onDirty={markDirty}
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
              note: "a notícia sai do site e do painel.",
              action: deleteNews,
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
              options={[{ value: "", label: "Nenhuma (notícia geral)" }, ...activities]}
              hint="A notícia aparece nas notícias gerais e também na página desta atividade."
              error={errors.activity_id}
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
            hint="Aparece nas listas de notícias. Até 300 caracteres."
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
                Fica em /noticias/{values.slug || "…"}. Se ficar vazio, é criado a partir do título.
                {initial.display === "publicado"
                  ? " Mudar o endereço de uma notícia publicada quebra as ligações já partilhadas."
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
      <RichTextEditor name="body" initial={initial.body} error={errors.body} />
    </EditorFrame>
  );
}
