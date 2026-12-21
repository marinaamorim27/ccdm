import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/admin/auth-shell";
import { RecoverForm } from "./recover-form";

export const metadata: Metadata = {
  title: "Recuperar palavra-passe",
  robots: { index: false, follow: false },
};

export default function RecoverPage() {
  return (
    <AuthShell
      title="Recuperar palavra-passe"
      intro="Indique o email da sua conta. Enviamos uma ligação para definir uma nova palavra-passe."
    >
      <RecoverForm />
      <p className="mt-6 text-sm">
        <Link href="/admin/entrar" className="underline underline-offset-4">
          Voltar à entrada
        </Link>
      </p>
    </AuthShell>
  );
}
