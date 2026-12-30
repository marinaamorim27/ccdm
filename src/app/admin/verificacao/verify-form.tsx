"use client";

import { useState, type FormEvent } from "react";
import { Field, FormError, SubmitButton } from "@/components/admin/form-fields";
import { authErrorMessage } from "@/lib/auth/errors";
import { createClient } from "@/lib/supabase/client";

export function VerifyForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const code = String(new FormData(event.currentTarget).get("code") ?? "").replace(/\s/g, "");
    const supabase = createClient();
    const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
    const factor = factors?.totp.find((item) => item.status === "verified");
    if (listError || !factor) {
      setError(authErrorMessage(listError ?? { code: "mfa_factor_not_found" }));
      setPending(false);
      return;
    }
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
      factorId: factor.id,
      code,
    });
    if (verifyError) {
      setError(authErrorMessage(verifyError));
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
        label="Código de verificação"
        id="code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9 ]{6,7}"
        maxLength={7}
        hint="O código de 6 dígitos da sua aplicação de autenticação."
        required
      />
      <FormError message={error} />
      <SubmitButton pending={pending}>{pending ? "A verificar…" : "Verificar"}</SubmitButton>
    </form>
  );
}
