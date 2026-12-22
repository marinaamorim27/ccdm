"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { TextArea, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { PhotoPicker } from "@/components/admin/photo-picker";
import { PublishControls } from "@/components/admin/publish-controls";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import type { PhotoOption } from "@/lib/admin/media/options";
import { savePage, type PageFormState } from "@/lib/admin/pages/actions";
import type { PageKey } from "@/lib/admin/pages/catalog";
import type { PageValues } from "@/lib/admin/pages/schema";
import type { DisplayStatus } from "@/lib/admin/status";
import type { RichTextDoc } from "@/lib/richtext/schema";

export function PageForm({
  pageKey,
  initial,
  body,
  cover,
  display,
  publishedLabel,
}: {
  pageKey: PageKey;
  initial: PageValues;
  body: RichTextDoc;
  cover: PhotoOption | null;
  /** `null` enquanto a página não foi escrita. */
  display: DisplayStatus | null;
  publishedLabel: string | null;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<PageFormState, FormData>(savePage, {
    status: "idle",
  });
  const [editedAt, setEditedAt] = useState<PageFormState | null>(null);
  const dirty = editedAt !== null && (editedAt === state || state.status === "error");
  const markDirty = () => setEditedAt(state);
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};

  useEffect(() => {
    if (state.status === "saved") router.refresh();
  }, [state, router]);

  return (
    <form action={action} onInput={markDirty} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="key" value={pageKey} />
      <FormMessages
        saved={state.status === "saved" ? `${state.message}.` : null}
        error={state.status === "error" ? state.message : null}
      />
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
        name="summary"
        rows={3}
        maxLength={300}
        defaultValue={values.summary}
        hint="Aparece em destaque antes do texto. Até 300 caracteres."
        error={errors.summary}
      />
      <RichTextEditor name="body" initial={body} error={errors.body} />
      <PhotoPicker name="cover_media_id" initial={cover} onChange={markDirty} />
      {errors.cover_media_id ? (
        <p className="text-sm font-medium text-accent-ink">{errors.cover_media_id}</p>
      ) : null}
      <details
        open={Boolean(errors.seo_title || errors.seo_description)}
        className="border border-ink/15 bg-white px-4 py-3"
      >
        <summary className="min-h-11 cursor-pointer content-center font-medium">
          Mais opções
        </summary>
        <div className="mt-3 flex flex-col gap-4">
          <TextField
            label="Título para pesquisa"
            name="seo_title"
            maxLength={70}
            defaultValue={values.seo_title}
            error={errors.seo_title}
            hint="Aparece no Google. Se ficar vazio, usa o título."
          />
          <TextArea
            label="Descrição para pesquisa"
            name="seo_description"
            rows={2}
            maxLength={160}
            defaultValue={values.seo_description}
            error={errors.seo_description}
          />
          {publishedLabel ? (
            <p>
              <span className="font-medium">Data de publicação:</span> {publishedLabel}
            </p>
          ) : null}
        </div>
      </details>
      <PublishControls
        state={display}
        pending={pending}
        dirty={dirty}
        scheduleError={errors.schedule_date}
        scheduleDefault={{ date: values.schedule_date, time: values.schedule_time }}
      />
    </form>
  );
}
