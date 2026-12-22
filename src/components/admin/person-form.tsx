"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { CheckboxField, SubmitButton, TextArea, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { PhotoPicker } from "@/components/admin/photo-picker";
import type { PhotoOption } from "@/lib/admin/media/options";
import { savePerson, type PersonFormState } from "@/lib/admin/people/actions";
import type { PersonValues } from "@/lib/admin/people/schema";

export const PUBLIC_CONSENT_HINT =
  "Marque só com autorização da própria pessoa (ou do encarregado de educação). Sem isto, o nome não aparece no site.";

export function PersonForm({
  id,
  initial,
  photo,
  savedMessage,
}: {
  id: string | null;
  initial: PersonValues;
  photo: PhotoOption | null;
  savedMessage?: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<PersonFormState, FormData>(savePerson, {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};

  useEffect(() => {
    if (state.status === "saved") router.refresh();
  }, [state, router]);

  return (
    <form action={action} noValidate className="flex flex-col gap-6">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <FormMessages
        saved={
          state.status === "saved" ? state.message : state.status === "idle" ? savedMessage : null
        }
        error={state.status === "error" ? state.message : null}
      />
      <TextField
        label="Nome"
        name="name"
        required
        maxLength={150}
        defaultValue={values.name}
        error={errors.name}
      />
      <CheckboxField
        key={`publico-${values.is_public}`}
        label="Autorizou aparecer no site"
        name="is_public"
        defaultChecked={values.is_public === "on"}
        hint={PUBLIC_CONSENT_HINT}
        error={errors.is_public}
      />
      <PhotoPicker name="photo_media_id" label="Fotografia" initial={photo} />
      {errors.photo_media_id ? (
        <p className="text-sm font-medium text-accent-ink">{errors.photo_media_id}</p>
      ) : null}
      <TextArea
        label="Nota biográfica"
        name="bio"
        rows={4}
        maxLength={2000}
        defaultValue={values.bio}
        error={errors.bio}
      />
      <div>
        <SubmitButton pending={pending}>{id ? "Guardar alterações" : "Criar pessoa"}</SubmitButton>
      </div>
    </form>
  );
}
