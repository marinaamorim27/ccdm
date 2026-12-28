"use client";

import { useActionState, type ComponentProps } from "react";
import { TextField } from "@/components/admin/form-fields";
import { updateMedia, type MediaFormState } from "@/lib/admin/media/actions";
import { formKey } from "@/lib/admin/form-key";

export function MediaEditForm(props: ComponentProps<typeof MediaEditFormFields>) {
  return <MediaEditFormFields key={formKey(props.alt, props.caption, props.credit)} {...props} />;
}

function MediaEditFormFields({
  id,
  alt,
  caption,
  credit,
}: {
  id: string;
  alt: string;
  caption: string;
  credit: string;
}) {
  const [state, action, pending] = useActionState<MediaFormState, FormData>(updateMedia, {
    status: "idle",
  });
  const errors = state.status === "error" ? state.fieldErrors : {};
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />
      <TextField
        label="Texto alternativo"
        name="alt"
        required
        maxLength={300}
        defaultValue={alt}
        hint="Descreva o que se vê, para quem não pode ver a imagem."
        error={errors.alt}
      />
      <TextField
        label="Legenda"
        name="caption"
        maxLength={500}
        defaultValue={caption}
        error={errors.caption}
      />
      <TextField
        label="Crédito"
        name="credit"
        maxLength={150}
        defaultValue={credit}
        error={errors.credit}
      />
      {state.status === "error" ? (
        <p role="alert" className="font-medium text-accent-ink">
          {state.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 self-start bg-ink px-5 font-semibold text-white disabled:opacity-60"
      >
        {pending ? "A guardar…" : "Guardar"}
      </button>
    </form>
  );
}
