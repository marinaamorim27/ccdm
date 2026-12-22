"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { TextArea, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { SubmitButton } from "@/components/admin/form-fields";
import { saveLocation, type LocationFormState } from "@/lib/admin/locations/actions";
import type { LocationValues } from "@/lib/admin/locations/schema";

export function LocationForm({
  id,
  initial,
  savedMessage,
}: {
  id: string | null;
  initial: LocationValues;
  savedMessage?: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<LocationFormState, FormData>(saveLocation, {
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
