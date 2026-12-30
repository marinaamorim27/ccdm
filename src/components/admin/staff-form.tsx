"use client";

import { useActionState } from "react";
import { SelectField, SubmitButton, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { useSaving } from "@/components/admin/saving";
import { saveStaff, type StaffFormState } from "@/lib/admin/staff/actions";
import type { StaffValues } from "@/lib/admin/staff/schema";

export function StaffForm({
  id,
  activityId,
  initial,
  people,
  idPrefix,
}: {
  id: string | null;
  activityId: string;
  initial: StaffValues;
  people: { value: string; label: string }[];
  idPrefix: string;
}) {
  const [state, action, pending] = useActionState<StaffFormState, FormData>(useSaving(saveStaff), {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <input type="hidden" name="activity_id" value={activityId} />
      <FormMessages error={state.status === "error" ? state.message : null} />
      <SelectField
        label="Pessoa"
        name="person_id"
        id={`${idPrefix}-pessoa`}
        required
        defaultValue={values.person_id}
        options={[{ value: "", label: "Escolha…" }, ...people]}
        error={errors.person_id}
        hint={
          people.length === 0
            ? "Não há mais ninguém para escolher. Registe primeiro a pessoa em Pessoas."
            : "Quem já é responsável desta atividade não aparece aqui. Quem não autorizou aparecer no site não é mostrado na página da atividade."
        }
      />
      <TextField
        label="Função"
        name="role_label"
        id={`${idPrefix}-funcao`}
        required
        maxLength={100}
        defaultValue={values.role_label}
        error={errors.role_label}
        hint="Por exemplo, Treinador ou Encenadora."
      />
      <div>
        <SubmitButton pending={pending}>
          {id ? "Guardar alterações" : "Acrescentar responsável"}
        </SubmitButton>
      </div>
    </form>
  );
}
