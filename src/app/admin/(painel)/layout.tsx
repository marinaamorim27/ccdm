import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { activityLinks } from "@/lib/admin/activities/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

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
  const activities = await activityLinks(await createClient());
  return (
    <AdminShell session={session} activities={activities}>
      {children}
    </AdminShell>
  );
}

function PainelSkeleton() {
  return (
    <p className="mx-auto w-full max-w-6xl px-6 py-16 text-sm text-muted" role="status">
      A verificar a sessão…
    </p>
  );
}
