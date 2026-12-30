import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NameForm, PasswordLinkForm } from "@/components/admin/account-forms";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { MFA_ENROLL_PATH, requireStaff } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "A minha conta",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <h1 className="text-3xl font-bold">A minha conta</h1>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}

const sectionClass = "mt-8 border border-ink/15 bg-white px-4 py-4";

async function Account() {
  const session = await requireStaff("editor");
  return (
    <>
      <p className="mt-2 text-muted">
        <span className="break-all">{session.email}</span>{" "}
        <span className="whitespace-nowrap">({ROLE_LABEL[session.role]})</span>
      </p>
      <section aria-labelledby="conta-nome-titulo" className={sectionClass}>
        <h2 id="conta-nome-titulo" className="text-xl font-semibold">
          Nome
        </h2>
        <div className="mt-3">
          <NameForm initial={session.fullName} />
        </div>
      </section>
      <section aria-labelledby="conta-senha-titulo" className={sectionClass}>
        <h2 id="conta-senha-titulo" className="text-xl font-semibold">
          Palavra-passe
        </h2>
        <p className="mt-2 text-muted">
          Enviamos para o seu email uma ligação para escolher uma palavra-passe nova.
        </p>
        <div className="mt-3">
          <PasswordLinkForm />
        </div>
      </section>
      <section aria-labelledby="conta-mfa-titulo" className={sectionClass}>
        <h2 id="conta-mfa-titulo" className="text-xl font-semibold">
          Verificação em dois passos
        </h2>
        {session.hasVerifiedFactor ? (
          <p className="mt-2">Ativa. Ao entrar, é pedido o código gerado no telemóvel.</p>
        ) : (
          <p className="mt-2">
            Não ativa.{" "}
            <Link href={MFA_ENROLL_PATH} className="underline underline-offset-4">
              Ativar a verificação em dois passos
            </Link>
          </p>
        )}
      </section>
    </>
  );
}
