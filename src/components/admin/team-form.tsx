"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { CheckboxField, SubmitButton, TextArea, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { saveTeam, type TeamFormState } from "@/lib/admin/teams/actions";
import type { TeamValues } from "@/lib/admin/teams/schema";

export function TeamForm({
  id,
  activityId,
  initial,
  idPrefix,
}: {
  id: string | null;
  activityId: string;
  initial: TeamValues;
  idPrefix: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<TeamFormState, FormData>(saveTeam, {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  useEffect(() => {
    if (state.status === "saved") router.refresh();
  }, [state, router]);
  const field = (name: string) => `${idPrefix}-${name}`;

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <input type="hidden" name="activity_id" value={activityId} />
      <FormMessages
        saved={state.status === "saved" ? state.message : null}
        error={state.status === "error" ? state.message : null}
      />
      <TextField
        label="Nome da equipa"
        name="name"
        id={field("nome")}
        required
        maxLength={120}
        defaultValue={values.name}
        error={errors.name}
        hint="Por exemplo, Seniores ou Grupo de teatro juvenil."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Escalão"
          name="age_group"
          id={field("escalao")}
          maxLength={60}
          defaultValue={values.age_group}
          error={errors.age_group}
        />
        <TextField
          label="Época"
          name="season"
          id={field("epoca")}
          maxLength={20}
          defaultValue={values.season}
          error={errors.season}
          hint="Por exemplo, 2026/27."
        />
      </div>
      <TextField
        label="Competição"
        name="competition"
        id={field("competicao")}
        maxLength={150}
        defaultValue={values.competition}
        error={errors.competition}
      />
      <TextArea
        label="Notas"
        name="notes"
        id={field("notas")}
        rows={2}
        maxLength={1000}
        defaultValue={values.notes}
        error={errors.notes}
      />
      <CheckboxField
        key={`${field("ativa")}-${values.is_active}`}
        label="Em atividade"
        name="is_active"
        id={field("ativa")}
        defaultChecked={values.is_active === "on"}
        hint="Só as equipas em atividade aparecem no site."
      />
      <div>
        <SubmitButton pending={pending}>
          {id ? "Guardar alterações" : "Acrescentar equipa"}
        </SubmitButton>
      </div>
    </form>
  );
}
