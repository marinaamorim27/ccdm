"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import {
  CheckboxField,
  SelectField,
  SubmitButton,
  TextField,
} from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { saveContact, type ContactFormState } from "@/lib/admin/contacts/actions";
import { CONTACT_KINDS, CONTACT_KIND_LABEL, type ContactValues } from "@/lib/admin/contacts/schema";

const KIND_OPTIONS = CONTACT_KINDS.map((kind) => ({
  value: kind,
  label: CONTACT_KIND_LABEL[kind],
}));

export function ContactForm({
  id,
  initial,
  idPrefix,
}: {
  id: string | null;
  initial: ContactValues;
  /** Prefixo dos ids dos campos: há vários formulários na mesma página. */
  idPrefix: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ContactFormState, FormData>(saveContact, {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};

  useEffect(() => {
    if (state.status === "saved") router.refresh();
  }, [state, router]);

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <FormMessages
        saved={state.status === "saved" ? state.message : null}
        error={state.status === "error" ? state.message : null}
      />
      <SelectField
        label="Tipo"
        name="kind"
        id={`${idPrefix}-tipo`}
        required
        defaultValue={values.kind}
        options={KIND_OPTIONS}
        error={errors.kind}
      />
      <TextField
        label="Nome"
        name="label"
        id={`${idPrefix}-nome`}
        required
        maxLength={80}
        defaultValue={values.label}
        error={errors.label}
        hint="O que aparece por cima do valor, por exemplo «Secretaria»."
      />
      <TextField
        label="Valor"
        name="value"
        id={`${idPrefix}-valor`}
        required
        maxLength={300}
        defaultValue={values.value}
        error={errors.value}
        hint="O email, o telefone, a morada ou o horário, tal como deve aparecer."
      />
      <TextField
        label="Ligação"
        name="url"
        id={`${idPrefix}-ligacao`}
        type="url"
        maxLength={500}
        defaultValue={values.url}
        error={errors.url}
        hint="Só para redes sociais e outros. Começa por https://."
      />
      <CheckboxField
        label="Mostrar no site"
        name="is_public"
        id={`${idPrefix}-publico`}
        defaultChecked={values.is_public === "on"}
      />
      <div>
        <SubmitButton pending={pending}>{id ? "Guardar alterações" : "Acrescentar"}</SubmitButton>
      </div>
    </form>
  );
}
