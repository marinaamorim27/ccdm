"use client";

import { useActionState, type ComponentProps } from "react";
import { TextArea, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { SubmitButton } from "@/components/admin/form-fields";
import { saveLocation, type LocationFormState } from "@/lib/admin/locations/actions";
import type { LocationValues } from "@/lib/admin/locations/schema";
import { formKey } from "@/lib/admin/form-key";

export function LocationForm(props: ComponentProps<typeof LocationFormFields>) {
  return <LocationFormFields key={formKey(props.initial)} {...props} />;
}

function LocationFormFields({ id, initial }: { id: string | null; initial: LocationValues }) {
  const [state, action, pending] = useActionState<LocationFormState, FormData>(saveLocation, {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};

  return (
    <form action={action} noValidate className="flex flex-col gap-6">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <FormMessages error={state.status === "error" ? state.message : null} />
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
      <div>
        <SubmitButton pending={pending}>{id ? "Guardar alterações" : "Criar local"}</SubmitButton>
      </div>
    </form>
  );
}
