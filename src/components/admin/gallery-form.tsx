"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { PublishControls } from "@/components/admin/publish-controls";
import {
  createGallery,
  saveGallery,
  type GalleryFormState,
  type NewGalleryState,
} from "@/lib/admin/galleries/actions";
import type { GalleryValues } from "@/lib/admin/galleries/schema";
import type { DisplayStatus } from "@/lib/admin/status";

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
      <FormMessages saved={null} error={state.status === "error" ? state.message : null} />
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

export function GalleryForm({
  id,
  initial,
  display,
  publishedLabel,
  activities,
  events,
  savedMessage,
}: {
  id: string;
  initial: GalleryValues;
  display: DisplayStatus;
  publishedLabel: string | null;
  activities: Option[];
  events: Option[];
  savedMessage?: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<GalleryFormState, FormData>(saveGallery, {
    status: "idle",
  });
  const [editedAt, setEditedAt] = useState<GalleryFormState | null>(null);
  const dirty = editedAt !== null && (editedAt === state || state.status === "error");
  const markDirty = () => setEditedAt(state);
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  const message =
    state.status === "saved" ? state.message : state.status === "idle" ? savedMessage : null;

  useEffect(() => {
    if (state.status === "saved") router.refresh();
  }, [state, router]);

  return (
    <form action={action} onInput={markDirty} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="id" value={id} />
      <FormMessages
        saved={message ? `${message}.` : null}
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
      <TextField
        label="Data"
        name="taken_on"
        type="date"
        defaultValue={values.taken_on}
        error={errors.taken_on}
      />
      <TextArea
        label="Descrição"
        name="description"
        rows={3}
        maxLength={1000}
        defaultValue={values.description}
        error={errors.description}
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <SelectField
          label="Atividade"
          name="activity_id"
          defaultValue={values.activity_id}
          options={[{ value: "", label: "Nenhuma" }, ...activities]}
          error={errors.activity_id}
        />
        <SelectField
          label="Evento"
          name="event_id"
          defaultValue={values.event_id}
          options={[{ value: "", label: "Nenhum" }, ...events]}
          error={errors.event_id}
        />
      </div>
      <details
        open={Boolean(errors.slug || errors.seo_title || errors.seo_description)}
        className="border border-ink/15 bg-white px-4 py-3"
      >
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
                Fica em /galeria/{values.slug || "…"}.
                {display === "publicado"
                  ? " Mudar o endereço de uma galeria publicada quebra as ligações já partilhadas."
                  : null}
              </>
            }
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
