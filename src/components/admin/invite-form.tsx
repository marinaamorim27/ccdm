"use client";

import { useActionState } from "react";
import { SelectField, SubmitButton, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { inviteMember, type InviteFormState } from "@/lib/admin/team/actions";
import { ROLE_LABEL, ROLES } from "@/lib/auth/roles";

const ROLE_OPTIONS = ROLES.map((role) => ({ value: role, label: ROLE_LABEL[role] }));

export function InviteForm() {
  const [state, action, pending] = useActionState<InviteFormState, FormData>(inviteMember, {
    status: "idle",
  });
  const values =
    state.status === "idle" ? { full_name: "", email: "", role: "editor" } : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <FormMessages error={state.status === "error" ? state.message : null} />
      <TextField
        label="Nome"
        name="full_name"
        id="convite-nome"
        required
        maxLength={120}
        defaultValue={values.full_name}
        error={errors.full_name}
      />
      <TextField
        label="Email"
        name="email"
        id="convite-email"
        type="email"
        required
        defaultValue={values.email}
        error={errors.email}
        hint="A pessoa recebe uma ligação, válida durante 24 horas, para definir a palavra-passe."
      />
      <SelectField
        label="Função"
        name="role"
        id="convite-funcao"
        required
        defaultValue={values.role}
        options={ROLE_OPTIONS}
        error={errors.role}
        hint="Quem é Administrador tem de ativar a verificação em dois passos no primeiro acesso."
      />
      <div>
        <SubmitButton pending={pending}>Enviar convite</SubmitButton>
      </div>
    </form>
  );
}
