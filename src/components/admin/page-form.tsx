"use client";

import { useActionState, useState, type ComponentProps } from "react";
import { TextArea, TextField } from "@/components/admin/form-fields";
import { EditorCard, EditorFrame, PublicLink } from "@/components/admin/editor-frame";
import { PhotoPicker } from "@/components/admin/photo-picker";
import { PreviewLink } from "@/components/admin/preview-link";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import type { PhotoOption } from "@/lib/admin/media/options";
import { savePage, type PageFormState } from "@/lib/admin/pages/actions";
import { pagePublicPath, type PageKey } from "@/lib/admin/pages/catalog";
import type { PageValues } from "@/lib/admin/pages/schema";
import type { DisplayStatus } from "@/lib/admin/status";
import type { RichTextDoc } from "@/lib/richtext/schema";
import { formKey } from "@/lib/admin/form-key";

export function PageForm(props: ComponentProps<typeof PageFormFields>) {
  return <PageFormFields key={formKey(props.initial, props.body, props.display)} {...props} />;
}

function PageFormFields({
  pageKey,
  name,
  where,
  initial,
  body,
  cover,
  display,
  publishedLabel,
}: {
  pageKey: PageKey;
  name: string;
  /** Em que página do site aparece. */
  where: string;
  initial: PageValues;
  body: RichTextDoc;
  cover: PhotoOption | null;
  /** `null` enquanto a página não foi escrita. */
  display: DisplayStatus | null;
  publishedLabel: string | null;
}) {
  const [state, action, pending] = useActionState<PageFormState, FormData>(savePage, {
    status: "idle",
  });
  const [dirty, setDirty] = useState(false);
  const markDirty = () => setDirty(true);
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};

  return (
    <EditorFrame
      action={action}
      id={null}
      back={{ href: "/admin/paginas", label: "Páginas" }}
      heading={name}
      state={display}
      view={
        display === "publicado" ? (
          <PublicLink href={pagePublicPath(pageKey)} />
        ) : display && pageKey !== "apresentacao" ? (
          <PreviewLink kind="pagina" id={pageKey} />
        ) : null
      }
      error={state.status === "error" ? state.message : null}
      pending={pending}
      dirty={dirty}
      onDirty={markDirty}
      scheduleError={errors.schedule_date}
      scheduleDefault={{ date: values.schedule_date, time: values.schedule_time }}
      publishedLabel={publishedLabel}
      moreError={Boolean(errors.summary || errors.seo_title || errors.seo_description)}
      moreSummary="Resumo, texto para pesquisa"
      aside={
        <>
          <EditorCard>
            <PhotoPicker name="cover_media_id" initial={cover} onChange={markDirty} wide />
            {errors.cover_media_id ? (
              <p className="text-sm font-medium text-accent-ink">{errors.cover_media_id}</p>
            ) : null}
          </EditorCard>
          <EditorCard title="Onde aparece">
            <p>{where}.</p>
            {display === null ? <p className="text-muted">Ainda não escrita.</p> : null}
            {pageKey === "apresentacao" && display !== "publicado" ? (
              <p className="text-sm text-muted">
                Só aparece na página inicial quando não há eventos nem notícias, por isso não tem
                pré-visualização.
              </p>
            ) : null}
          </EditorCard>
        </>
      }
      more={
        <>
          <TextArea
            label="Resumo"
            name="summary"
            rows={3}
            maxLength={300}
            defaultValue={values.summary}
            hint="Aparece em destaque antes do texto. Até 300 caracteres."
            error={errors.summary}
          />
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
        </>
      }
    >
      <input type="hidden" name="key" value={pageKey} />
      <TextField
        label="Título"
        name="title"
        required
        maxLength={200}
        defaultValue={values.title}
        error={errors.title}
      />
      <RichTextEditor name="body" initial={body} error={errors.body} />
    </EditorFrame>
  );
}
