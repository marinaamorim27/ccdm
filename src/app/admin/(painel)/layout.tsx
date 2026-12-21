import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { requireStaff } from "@/lib/auth/session";

/**
 * Layout das páginas do painel. A verificação (sessão, conta ativa, verificação
 * em dois passos) é feita no servidor ANTES de renderizar o conteúdo.
 */
export default function PainelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <Suspense fallback={<PainelSkeleton />}>
        <Guard>{children}</Guard>
      </Suspense>
    </div>
  );
}

async function Guard({ children }: { children: React.ReactNode }) {
  const session = await requireStaff("editor");
  return (
    <>
      <header className="border-b border-ink/15 bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-6 py-3">
          <Link href="/admin" className="flex items-center gap-3">
            <Image src="/marca/ccdm-simbolo.webp" alt="" width={36} height={36} />
            <span className="text-sm font-semibold">CCDM · Gestão</span>
          </Link>
          <div className="flex items-center gap-5 text-sm">
            <span className="hidden text-muted sm:inline">
              {session.fullName || session.email} · {ROLE_LABEL[session.role]}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      {children}
    </>
  );
}

function PainelSkeleton() {
  return (
    <p className="mx-auto w-full max-w-6xl px-6 py-16 text-sm text-muted" role="status">
      A verificar a sessão…
    </p>
  );
}
