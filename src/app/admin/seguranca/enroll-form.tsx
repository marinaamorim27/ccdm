"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Field, FormError, SubmitButton } from "@/components/admin/form-fields";
import { authErrorMessage } from "@/lib/auth/errors";
import { createClient } from "@/lib/supabase/client";

type Enrollment = { factorId: string; qrCode: string; secret: string };

export function EnrollForm() {
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = createClient();
      // Limpa tentativas anteriores que ficaram por confirmar.
      const { data: factors } = await supabase.auth.mfa.listFactors();
      for (const factor of factors?.all ?? []) {
        if (factor.status === "unverified") {
          await supabase.auth.mfa.unenroll({ factorId: factor.id });
        }
      }
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `CCDM ${new Date().toISOString().slice(0, 10)}`,
      });
      if (cancelled) return;
      if (enrollError || !data) {
        setError(authErrorMessage(enrollError));
        return;
      }
      setEnrollment({ factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enrollment) return;
    setPending(true);
    setError(null);
    const code = String(new FormData(event.currentTarget).get("code") ?? "").replace(/\s/g, "");
    const { error: verifyError } = await createClient().auth.mfa.challengeAndVerify({
      factorId: enrollment.factorId,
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

  if (!enrollment) {
    return error ? (
      <FormError message={error} />
    ) : (
      <p className="text-sm text-muted">A preparar…</p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
        <li>
          Instale uma aplicação de autenticação no telemóvel (por exemplo, Google Authenticator ou
          Microsoft Authenticator).
        </li>
        <li>Na aplicação, leia o código QR abaixo.</li>
        <li>Introduza o código de 6 dígitos que a aplicação mostra.</li>
      </ol>
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG gerado pelo Supabase (data URL) */}
      <img
        src={enrollment.qrCode}
        alt="Código QR para configurar a aplicação de autenticação"
        width={180}
        height={180}
        className="border border-ink/15 bg-white p-2"
      />
      <details className="text-sm">
        <summary className="cursor-pointer">Não consigo ler o código QR</summary>
        <p className="mt-2">Introduza esta chave manualmente na aplicação:</p>
        <code className="mt-1 block break-all bg-ink/5 p-2" data-testid="totp-secret">
          {enrollment.secret}
        </code>
      </details>
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field
          label="Código de verificação"
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}"
          maxLength={7}
          required
        />
        <FormError message={error} />
        <SubmitButton pending={pending}>{pending ? "A ativar…" : "Ativar"}</SubmitButton>
      </form>
    </div>
  );
}
