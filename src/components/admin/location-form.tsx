"use client";

import { useActionState, useState, type ComponentProps, type ReactNode } from "react";
import { TextArea, TextField } from "@/components/admin/form-fields";
import { EditorFrame } from "@/components/admin/editor-frame";
import {
  deleteLocation,
  saveLocation,
  type LocationFormState,
} from "@/lib/admin/locations/actions";
import type { LocationValues } from "@/lib/admin/locations/schema";
import { formKey } from "@/lib/admin/form-key";

export function LocationForm(props: ComponentProps<typeof LocationFormFields>) {
  return <LocationFormFields key={formKey(props.initial)} {...props} />;
}

function LocationFormFields({
  id,
  initial,
  canDelete = false,
  aside,
}: {
  id: string | null;
  initial: LocationValues;
  canDelete?: boolean;
  /** Onde o local é usado. */
  aside?: ReactNode;
}) {
  const [state, action, pending] = useActionState<LocationFormState, FormData>(saveLocation, {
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
      back={{ href: "/admin/locais", label: "Locais" }}
      heading={id ? initial.name : "Novo local"}
      state={null}
      error={state.status === "error" ? state.message : null}
      pending={pending}
      dirty={dirty}
      onDirty={markDirty}
      aside={aside}
      remove={
        id && canDelete
          ? {
              id,
              title: initial.name,
              note: "só é possível se o local não estiver a ser usado.",
              action: deleteLocation,
            }
          : null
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
      <TextField
        label="Morada"
        name="address"
        maxLength={300}
        defaultValue={values.address}
        error={errors.address}
      />
      <TextField
        label="Ligação para o mapa"
        name="maps_url"
        type="url"
        inputMode="url"
        maxLength={500}
        defaultValue={values.maps_url}
        error={errors.maps_url}
        hint="Copie a ligação de partilha do Google Maps ou do OpenStreetMap (começa por https://)."
      />
      <TextArea
        label="Notas"
        name="notes"
        rows={3}
        maxLength={1000}
        defaultValue={values.notes}
        error={errors.notes}
        hint="Por exemplo, por onde se entra ou onde estacionar."
      />
    </EditorFrame>
  );
}
