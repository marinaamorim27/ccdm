"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { SelectField, TextArea, TextField } from "@/components/admin/form-fields";
import { PhotoPicker } from "@/components/admin/photo-picker";
import { PublishControls } from "@/components/admin/publish-controls";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import type { PhotoOption } from "@/lib/admin/media/options";
import { saveNews, type NewsFormState } from "@/lib/admin/news/actions";
import type { NewsValues } from "@/lib/admin/news/schema";
import type { DisplayStatus } from "@/lib/admin/status";
import type { RichTextDoc } from "@/lib/richtext/schema";

export type NewsFormInitial = {
  id: string | null;
  values: NewsValues;
  body: RichTextDoc;
  cover: PhotoOption | null;
  display: DisplayStatus | null;
  /** Data de publicação já formatada, quando existe. */
  publishedLabel: string | null;
};

export function NewsForm({
  initial,
  activities,
  savedMessage,
}: {
  initial: NewsFormInitial;
  activities: { value: string; label: string }[];
  /** Mensagem a mostrar depois de criar (a página chega por redirecionamento). */
  savedMessage?: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<NewsFormState, FormData>(saveNews, {
    status: "idle",
  });
  // Estado da ação no momento da última alteração: depois de gravar com
  // sucesso deixa de haver alterações por guardar.
  const [editedAt, setEditedAt] = useState<NewsFormState | null>(null);
  const dirty = editedAt !== null && (editedAt === state || state.status === "error");
  const markDirty = () => setEditedAt(state);
  const values = state.status === "idle" ? initial.values : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  const message =
    state.status === "saved" ? state.message : state.status === "idle" ? savedMessage : null;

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
      <SelectField
        label="Atividade"
        name="activity_id"
        defaultValue={values.activity_id}
        options={[{ value: "", label: "Nenhuma" }, ...activities]}
        hint="A notícia aparece também na página da atividade."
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
