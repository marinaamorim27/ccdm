import Image from "next/image";
import type { ReactNode } from "react";

/** Moldura das páginas de entrada, recuperação e segurança da área de gestão. */
export function AuthShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="flex flex-1 items-center justify-center px-6 py-16"
    >
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 border-b border-ink/15 pb-5">
          <Image src="/marca/ccdm-simbolo.webp" alt="" width={44} height={44} priority />
          <div className="leading-tight">
            <p className="text-sm font-semibold">CCDM</p>
            <p className="text-xs text-muted">Área de gestão</p>
          </div>
        </div>
        <h1 className="mt-8 text-2xl font-semibold">{title}</h1>
        {intro ? <div className="mt-2 text-sm text-muted">{intro}</div> : null}
        <div className="mt-8">{children}</div>
      </div>
    </main>
  );
}
