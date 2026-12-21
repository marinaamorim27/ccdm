import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/admin/auth-shell";
import { requireAuthenticated } from "@/lib/auth/session";
import { NewPasswordForm } from "./new-password-form";

export const metadata: Metadata = {
  title: "Nova palavra-passe",
  robots: { index: false, follow: false },
};

export default function NewPasswordPage() {
  return (
    <AuthShell title="Definir palavra-passe">
      <Suspense fallback={<p className="text-sm text-muted">A verificar a ligação…</p>}>
        <Guarded />
      </Suspense>
    </AuthShell>
  );
}

async function Guarded() {
  await requireAuthenticated();
  return <NewPasswordForm />;
}
