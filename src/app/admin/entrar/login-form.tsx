"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field, FormError, SubmitButton } from "@/components/admin/form-fields";
import { authErrorMessage } from "@/lib/auth/errors";
import { safeAdminRedirect } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/client";

/**
 * A autenticação é feita a partir do browser: os limites de tentativas do
 * Supabase aplicam-se assim ao IP de cada pessoa (e não ao IP do servidor).
 */
export function LoginForm() {
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(
    searchParams.get("erro") === "ligacao-invalida"
      ? "A ligação expirou ou já foi usada. Peça uma nova."
      : null,
  );
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const { error: signInError } = await createClient().auth.signInWithPassword({
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
    });
    if (signInError) {
      setError(authErrorMessage(signInError));
      setPending(false);
      return;
    }
    // Navegação completa: a sessão mudou e nada do estado anterior do
    // router (incluindo páginas guardadas em cache) deve ser reaproveitado.
    window.location.replace(safeAdminRedirect(searchParams.get("next")));
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate={false}>
      <Field label="Email" id="email" name="email" type="email" autoComplete="username" required />
      <Field
        label="Palavra-passe"
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />
      <FormError message={error} />
      <SubmitButton pending={pending}>{pending ? "A entrar…" : "Entrar"}</SubmitButton>
    </form>
  );
}
