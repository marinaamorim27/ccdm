"use client";

import { useActionState, useState, type ComponentProps } from "react";
import { CheckboxField, TextArea, TextField } from "@/components/admin/form-fields";
import { EditorCard, EditorFrame } from "@/components/admin/editor-frame";
import { PhotoPicker } from "@/components/admin/photo-picker";
import type { PhotoOption } from "@/lib/admin/media/options";
import { deletePerson, savePerson, type PersonFormState } from "@/lib/admin/people/actions";
import type { PersonValues } from "@/lib/admin/people/schema";
import { formKey } from "@/lib/admin/form-key";

export const PUBLIC_CONSENT_HINT =
  "Marque só com autorização da própria pessoa (ou do encarregado de educação). Sem isto, o nome não aparece no site.";

export function PersonForm(props: ComponentProps<typeof PersonFormFields>) {
  return <PersonFormFields key={formKey(props.initial)} {...props} />;
}

function PersonFormFields({
  id,
  initial,
  photo,
  roles = [],
}: {
  id: string | null;
  initial: PersonValues;
  photo: PhotoOption | null;
  /** Funções no clube: de onde a pessoa sai se for eliminada. */
  roles?: string[];
}) {
  const [state, action, pending] = useActionState<PersonFormState, FormData>(savePerson, {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};

  const [dirty, setDirty] = useState(false);
  const markDirty = () => setDirty(true);

  return (
    <EditorFrame
      action={action}
      id={id}
      publishable={false}
      back={{ href: "/admin/pessoas", label: "Pessoas" }}
      heading={id ? initial.name : "Nova pessoa"}
      state={null}
      error={state.status === "error" ? state.message : null}
      pending={pending}
      dirty={dirty}
      onDirty={markDirty}
      remove={
        id
          ? {
              id,
              title: initial.name,
              note: "a pessoa sai do site, do painel e das funções que tem no clube.",
              details: roles.length ? (
                <>
                  <p>Também sai de:</p>
                  <ul className="list-disc pl-5">
                    {roles.map((role) => (
                      <li key={role}>{role}</li>
                    ))}
                  </ul>
                </>
              ) : null,
              action: deletePerson,
            }
          : null
      }
      aside={
        <>
          <EditorCard>
            <PhotoPicker
              name="photo_media_id"
              label="Fotografia"
              initial={photo}
              onChange={markDirty}
              wide
            />
            {errors.photo_media_id ? (
              <p className="text-sm font-medium text-accent-ink">{errors.photo_media_id}</p>
            ) : null}
          </EditorCard>
          {id ? (
            <EditorCard title="Funções no clube">
              {roles.length ? (
                <ul className="list-disc pl-5">
                  {roles.map((role) => (
                    <li key={role}>{role}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted">
                  Ainda sem funções. Escolha esta pessoa na Direção ou nos responsáveis de uma
                  atividade.
                </p>
              )}
            </EditorCard>
          ) : null}
        </>
      }
    >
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
      <TextArea
        label="Nota biográfica"
        name="bio"
        rows={4}
        maxLength={2000}
        defaultValue={values.bio}
        error={errors.bio}
      />
    </EditorFrame>
  );
}
