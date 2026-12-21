import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/admin/auth-shell";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { requireAuthenticated } from "@/lib/auth/session";
import { VerifyForm } from "./verify-form";

export const metadata: Metadata = {
  title: "Verificação em dois passos",
  robots: { index: false, follow: false },
};

export default function VerifyPage() {
  return (
    <AuthShell
      title="Verificação em dois passos"
      intro="Abra a aplicação de autenticação no telemóvel e introduza o código do CCDM."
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
  await requireAuthenticated();
  return <VerifyForm />;
}
