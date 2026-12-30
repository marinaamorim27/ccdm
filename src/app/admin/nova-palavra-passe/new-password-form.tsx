"use client";

import { useState, type FormEvent } from "react";
import { Field, FormError, SubmitButton } from "@/components/admin/form-fields";
import { authErrorMessage, validateNewPassword } from "@/lib/auth/errors";
import { createClient } from "@/lib/supabase/client";

export function NewPasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const validation = validateNewPassword(password, String(form.get("confirmation") ?? ""));
    if (validation) {
      setError(validation);
      return;
    }
    setPending(true);
    setError(null);
    const { error: updateError } = await createClient().auth.updateUser({ password });
    if (updateError) {
      setError(authErrorMessage(updateError));
      setPending(false);
      return;
    }
    // Navegação completa: a sessão mudou e nada do estado anterior do
    // router (incluindo páginas guardadas em cache) deve ser reaproveitado.
    window.location.replace("/admin");
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <Field
        label="Nova palavra-passe"
        id="password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={10}
        maxLength={72}
        hint="Pelo menos 10 caracteres, com letras e números."
        required
      />
      <Field
        label="Repetir a palavra-passe"
        id="confirmation"
        name="confirmation"
        type="password"
        autoComplete="new-password"
        required
      />
      <FormError message={error} />
      <SubmitButton pending={pending}>
        {pending ? "A guardar…" : "Guardar palavra-passe"}
      </SubmitButton>
    </form>
  );
}
