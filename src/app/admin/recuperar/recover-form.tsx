"use client";

import { useState, type FormEvent } from "react";
import { Field, FormError, SubmitButton } from "@/components/admin/form-fields";
import { authErrorMessage } from "@/lib/auth/errors";
import { createClient } from "@/lib/supabase/client";

export function RecoverForm() {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    const { error: resetError } = await createClient().auth.resetPasswordForEmail(email);
    setPending(false);
    // Só mostramos erros de limite de pedidos; para o resto, a mesma mensagem
    // de sucesso, para não revelar se o email tem conta.
    if (resetError?.code?.startsWith("over_")) {
      setError(authErrorMessage(resetError));
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <p role="status" className="text-sm leading-relaxed">
        Se existir uma conta com esse email, vai receber uma mensagem com uma ligação para definir
        uma nova palavra-passe. Verifique também a pasta de spam.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <Field label="Email" id="email" name="email" type="email" autoComplete="username" required />
      <FormError message={error} />
      <SubmitButton pending={pending}>{pending ? "A enviar…" : "Enviar ligação"}</SubmitButton>
    </form>
  );
}
