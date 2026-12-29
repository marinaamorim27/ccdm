"use client";

import { useActionState, useState, type ComponentProps, type ReactNode } from "react";
import { EditorCard, EditorFrame } from "@/components/admin/editor-frame";
import { TextField } from "@/components/admin/form-fields";
import { deleteMedia, updateMedia, type MediaFormState } from "@/lib/admin/media/actions";
import { CAPTION_HINT } from "@/lib/admin/media/options";
import { formKey } from "@/lib/admin/form-key";

export function MediaEditForm(props: ComponentProps<typeof MediaEditFormFields>) {
  return <MediaEditFormFields key={formKey(props.caption)} {...props} />;
}

function MediaEditFormFields({
  id,
  caption,
  title,
  canDelete,
  uses,
  children,
}: {
  id: string;
  caption: string;
  /** Nome da fotografia ao confirmar que se elimina. */
  title: string;
  canDelete: boolean;
  /** Onde está a ser usada. */
  uses: ReactNode;
  children: ReactNode;
}) {
  const [state, action, pending] = useActionState<MediaFormState, FormData>(updateMedia, {
    status: "idle",
  });
  const errors = state.status === "error" ? state.fieldErrors : {};
  const [dirty, setDirty] = useState(false);
  const markDirty = () => setDirty(true);
  return (
    <EditorFrame
      action={action}
      id={id}
      publishable={false}
      back={{ href: "/admin/fotografias", label: "Fotografias" }}
      heading="Fotografia"
      state={null}
      error={state.status === "error" ? state.message : null}
      pending={pending}
      dirty={dirty}
      onDirty={markDirty}
      remove={
        canDelete
          ? {
              id,
              title,
              note: "só é possível se a fotografia não estiver a ser usada.",
              action: deleteMedia,
            }
          : null
      }
      aside={
        <>
          <EditorCard>
            {" "}
            <TextField
              label="Legenda"
              name="caption"
              maxLength={500}
              defaultValue={caption}
              hint={CAPTION_HINT}
              error={errors.caption}
            />
          </EditorCard>
          {uses}
        </>
      }
    >
      {children}
    </EditorFrame>
  );
}
