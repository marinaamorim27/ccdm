"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { SubmitButton, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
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
  const router = useRouter();
  const [state, action, pending] = useActionState<GalleryItemState, FormData>(saveGalleryItem, {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  useEffect(() => {
    if (state.status === "saved") router.refresh();
  }, [state, router]);
  const field = (name: string) => `foto-${mediaId}-${name}`;

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="gallery_id" value={galleryId} />
      <input type="hidden" name="media_id" value={mediaId} />
      <FormMessages
        saved={state.status === "saved" ? state.message : null}
        error={state.status === "error" ? state.message : null}
      />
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
