import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/admin/auth-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Entrar",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <AuthShell title="Entrar" intro="Acesso reservado à equipa do CCDM.">
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="mt-6 text-sm">
        <Link href="/admin/recuperar" className="underline underline-offset-4">
          Esqueci-me da palavra-passe
        </Link>
      </p>
    </AuthShell>
  );
}
