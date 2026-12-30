import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/admin/auth-shell";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { requireAuthenticated } from "@/lib/auth/session";
import { EnrollForm } from "./enroll-form";

export const metadata: Metadata = {
  title: "Ativar verificação em dois passos",
  robots: { index: false, follow: false },
};

export default function SecurityPage() {
  return (
    <AuthShell
      title="Ativar verificação em dois passos"
      intro="Para proteger a conta, além da palavra-passe é pedido um código gerado no telemóvel."
    >
      <Suspense fallback={<p className="text-sm text-muted">A carregar…</p>}>
        <Guarded />
      </Suspense>
      <div className="mt-6">
        <SignOutButton />
      </div>
    </AuthShell>
  );
}

async function Guarded() {
  const { input } = await requireAuthenticated();
  if (input.hasVerifiedFactor) {
    return (
      <p className="text-sm">
        A verificação em dois passos já está ativa nesta conta.{" "}
        <a href="/admin" className="underline underline-offset-4">
          Ir para o painel
        </a>
      </p>
    );
  }
  return <EnrollForm />;
}
