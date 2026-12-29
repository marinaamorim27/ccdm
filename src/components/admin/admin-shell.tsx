import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { ToastProvider } from "@/components/admin/saving";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { navFor, type ActivityLink } from "@/lib/admin/nav";
import { ROLE_LABEL } from "@/lib/auth/roles";
import type { StaffSession } from "@/lib/auth/session";

/**
 * Moldura do painel: barra superior, menu por função e área de conteúdo. A barra
 * fica fixa no topo; no computador o menu também fica, e desliza por si quando
 * não cabe no ecrã. A altura da barra (3,5rem) repete-se no menu, na barra de
 * edição (editor-frame.tsx) e em globals.css.
 */
export function AdminShell({
  session,
  activities,
  children,
}: {
  session: StaffSession;
  activities: ActivityLink[];
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-paper">
      <header data-painel className="sticky top-0 z-40 bg-night text-on-night">
        <div className="flex h-14 items-center justify-between gap-4 px-4 lg:px-6">
          <Link href="/admin" className="flex min-w-0 items-center gap-3">
            <Image
              src="/marca/ccdm-simbolo-negativo.webp"
              alt=""
              width={32}
              height={36}
              className="h-9 w-8 shrink-0"
            />
            <span className="truncate font-semibold">CCDM · Gestão</span>
          </Link>
          <div className="flex shrink-0 items-center gap-4 text-sm">
            <a href="/" target="_blank" rel="noopener" className="underline underline-offset-4">
              Ver site<span className="sr-only"> (abre num novo separador)</span>
            </a>
            <SignOutButton className="underline underline-offset-4" />
          </div>
        </div>
      </header>
      <div className="flex flex-1 flex-col lg:flex-row">
        <aside className="border-ink/15 bg-white lg:sticky lg:top-14 lg:h-[calc(100dvh-3.5rem)] lg:w-60 lg:shrink-0 lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:border-r lg:py-4">
          <div className="hidden px-4 pb-4 text-sm lg:block">
            <p className="truncate font-medium" title={session.email ?? undefined}>
              {session.fullName || session.email}
            </p>
            <p className="text-muted">{ROLE_LABEL[session.role]}</p>
          </div>
          <AdminNav items={navFor(session.role)} activities={activities} />
        </aside>
        <div className="min-w-0 flex-1">
          <ToastProvider>{children}</ToastProvider>
        </div>
      </div>
    </div>
  );
}
