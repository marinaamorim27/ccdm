"use client";

import { useActionState } from "react";
import { SubmitButton, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { useSaving } from "@/components/admin/saving";
import {
  saveGalleryItem,
  type GalleryItemState,
  type GalleryItemValues,
} from "@/lib/admin/galleries/actions";

/** Legenda de uma fotografia da galeria (a mesma em todo o site). */
export function GalleryItemForm({
  galleryId,
  mediaId,
  initial,
}: {
  galleryId: string;
  mediaId: string;
  initial: GalleryItemValues;
}) {
  const [state, action, pending] = useActionState<GalleryItemState, FormData>(
    useSaving(saveGalleryItem),
    {
      status: "idle",
    },
  );
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  const field = (name: string) => `foto-${mediaId}-${name}`;

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="gallery_id" value={galleryId} />
      <input type="hidden" name="media_id" value={mediaId} />
      <FormMessages error={state.status === "error" ? state.message : null} />
      <TextField
        label="Legenda"
        name="caption"
        id={field("legenda")}
        maxLength={500}
        defaultValue={values.caption}
        error={errors.caption}
        hint="Aparece por baixo da fotografia. É a mesma em todo o site."
      />
      <div>
        <SubmitButton pending={pending}>Guardar</SubmitButton>
      </div>
    </form>
  );
}
