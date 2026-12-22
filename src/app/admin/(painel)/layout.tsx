import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireStaff } from "@/lib/auth/session";

/**
 * Layout das páginas do painel. A verificação (sessão, conta ativa, verificação
 * em dois passos) é feita no servidor ANTES de renderizar o conteúdo. Cada
 * página e cada ação voltam a verificar.
 */
export default function PainelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<PainelSkeleton />}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}

async function Guard({ children }: { children: React.ReactNode }) {
  const session = await requireStaff("editor");
  return <AdminShell session={session}>{children}</AdminShell>;
}

function PainelSkeleton() {
  return (
    <p className="mx-auto w-full max-w-6xl px-6 py-16 text-sm text-muted" role="status">
      A verificar a sessão…
    </p>
  );
}
