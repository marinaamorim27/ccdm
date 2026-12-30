"use client";

import { useActionState } from "react";
import { SubmitButton, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import {
  saveOwnName,
  sendPasswordLink,
  type NameFormState,
  type PasswordLinkState,
} from "@/lib/admin/account/actions";

export function NameForm({ initial }: { initial: string }) {
  const [state, action, pending] = useActionState<NameFormState, FormData>(saveOwnName, {
    status: "idle",
  });
  const value = state.status === "idle" ? initial : state.values.full_name;
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <FormMessages
        saved={state.status === "saved" ? state.message : null}
        error={state.status === "error" ? state.message : null}
      />
      <TextField
        label="Nome"
        name="full_name"
        id="conta-nome"
        required
        maxLength={120}
        autoComplete="name"
        defaultValue={value}
        error={state.status === "error" ? state.fieldErrors.full_name : undefined}
        hint="Aparece no menu do painel e no histórico de alterações."
      />
      <div>
        <SubmitButton pending={pending}>Guardar nome</SubmitButton>
      </div>
    </form>
  );
}

export function PasswordLinkForm() {
  const [state, action, pending] = useActionState<PasswordLinkState>(sendPasswordLink, {
    status: "idle",
  });
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormMessages
        saved={state.status === "sent" ? state.message : null}
        error={state.status === "error" ? state.message : null}
      />
      <div>
        <SubmitButton pending={pending}>Enviar ligação para mudar a palavra-passe</SubmitButton>
      </div>
    </form>
  );
}
