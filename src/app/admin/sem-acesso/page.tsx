import type { Metadata } from "next";
import { AuthShell } from "@/components/admin/auth-shell";
import { SignOutButton } from "@/components/admin/sign-out-button";

export const metadata: Metadata = {
  title: "Sem acesso",
  robots: { index: false, follow: false },
};

export default function NoAccessPage() {
  return (
    <AuthShell
      title="Conta sem acesso"
      intro="Esta conta está desativada ou ainda não tem permissões na área de gestão. Contacte um administrador do CCDM."
    >
      <SignOutButton />
    </AuthShell>
  );
}
