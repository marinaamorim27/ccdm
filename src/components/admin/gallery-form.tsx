"use client";

import Link from "next/link";
import { useActionState, useId, useState, type ComponentProps, type ReactNode } from "react";
import { SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { EditorCard, EditorFrame, PublicLink } from "@/components/admin/editor-frame";
import { PreviewLink } from "@/components/admin/preview-link";
import {
  createGallery,
  deleteGallery,
  saveGallery,
  type GalleryFormState,
  type NewGalleryState,
} from "@/lib/admin/galleries/actions";
import type { GalleryValues } from "@/lib/admin/galleries/schema";
import type { DisplayStatus } from "@/lib/admin/status";
import { formKey } from "@/lib/admin/form-key";

type Option = { value: string; label: string };

/** Formulário curto de "Nova galeria": título, data e descrição. */
export function NewGalleryForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<NewGalleryState, FormData>(createGallery, {
    status: "idle",
  });
  const values =
    state.status === "idle" ? { title: "", taken_on: today, description: "" } : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  return (
    <form action={action} noValidate className="flex flex-col gap-6">
      <FormMessages error={state.status === "error" ? state.message : null} />
      <TextField
        label="Título"
        name="title"
        required
        maxLength={200}
        defaultValue={values.title}
        error={errors.title}
      />
      <TextField
        label="Data"
        name="taken_on"
        type="date"
        defaultValue={values.taken_on}
        error={errors.taken_on}
        hint="O dia em que as fotografias foram tiradas."
      />
      <TextArea
        label="Descrição"
        name="description"
        rows={3}
        maxLength={1000}
        defaultValue={values.description}
        error={errors.description}
      />
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton pending={pending}>Criar galeria</SubmitButton>
        <Link href="/admin/galerias" className="underline underline-offset-4">
          Cancelar
        </Link>
      </div>
    </form>
  );
}

export function GalleryForm(props: ComponentProps<typeof GalleryFormFields>) {
  return <GalleryFormFields key={formKey(props.initial, props.display)} {...props} />;
}

function GalleryFormFields({
  id,
  initial,
  display,
  publishedLabel,
  activities,
  events,
  removeDetails,
  notice,
  children,
}: {
  id: string;
  initial: GalleryValues;
  display: DisplayStatus;
  publishedLabel: string | null;
  activities: Option[];
  events: Option[];
  /** O que acontece às fotografias ao eliminar; `null` se a pessoa não a pode eliminar. */
  removeDetails: ReactNode;
  notice?: ReactNode;
  /** As fotografias, que têm formulários próprios. */
  children: ReactNode;
}) {
  const [state, action, pending] = useActionState<GalleryFormState, FormData>(saveGallery, {
    status: "idle",
  });
  const [dirty, setDirty] = useState(false);
  const markDirty = () => setDirty(true);
  const formId = useId();
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};

  return (
    <EditorFrame
      detached={{ formId }}
      action={action}
      id={id}
      back={{ href: "/admin/galerias", label: "Galerias" }}
      heading={initial.title}
      state={display}
      view={
        display === "publicado" ? (
          <PublicLink href={`/galeria/${initial.slug}`} />
        ) : (
          <PreviewLink kind="galeria" id={id} />
        )
      }
      notice={notice}
      error={state.status === "error" ? state.message : null}
      pending={pending}
      dirty={dirty}
      onDirty={markDirty}
      scheduleError={errors.schedule_date}
      scheduleDefault={{ date: values.schedule_date, time: values.schedule_time }}
      publishedLabel={publishedLabel}
      moreError={Boolean(errors.slug || errors.seo_title || errors.seo_description)}
      moreSummary="Endereço, texto para pesquisa"
      remove={
        removeDetails
          ? {
              id,
              title: initial.title,
              note: "a galeria sai do site e do painel. As fotografias ficam na biblioteca.",
              details: removeDetails,
              action: deleteGallery,
            }
          : null
      }
      aside={
        <EditorCard title="Sobre a galeria">
          <TextField
            form={formId}
            label="Data"
            name="taken_on"
            type="date"
            defaultValue={values.taken_on}
            error={errors.taken_on}
          />
          <TextArea
            form={formId}
            label="Descrição"
            name="description"
            rows={3}
            maxLength={1000}
            defaultValue={values.description}
            error={errors.description}
          />
          <SelectField
            form={formId}
            label="Atividade"
            name="activity_id"
            defaultValue={values.activity_id}
            options={[{ value: "", label: "Nenhuma" }, ...activities]}
            error={errors.activity_id}
          />
          <SelectField
            form={formId}
            label="Evento"
            name="event_id"
            defaultValue={values.event_id}
            options={[{ value: "", label: "Nenhum" }, ...events]}
            error={errors.event_id}
          />
        </EditorCard>
      }
      more={
        <>
          <TextField
            form={formId}
            label="Endereço"
            name="slug"
            maxLength={120}
            defaultValue={values.slug}
            error={errors.slug}
            hint={
              <>
                Fica em /galeria/{values.slug || "…"}.
                {display === "publicado"
                  ? " Mudar o endereço de uma galeria publicada quebra as ligações já partilhadas."
                  : null}
              </>
            }
          />
          <TextField
            form={formId}
            label="Título para pesquisa"
            name="seo_title"
            maxLength={70}
            defaultValue={values.seo_title}
            error={errors.seo_title}
            hint="Aparece no Google. Se ficar vazio, usa o título."
          />
          <TextArea
            form={formId}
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
      <TextField
        form={formId}
        label="Título"
        name="title"
        required
        maxLength={200}
        defaultValue={values.title}
        error={errors.title}
      />
      {children}
    </EditorFrame>
  );
}
