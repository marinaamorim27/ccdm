import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Entrar",
  robots: { index: false, follow: false },
};

/** Provisório: o formulário de entrada é implementado na Fase 4. */
export default function LoginPage() {
  return (
    <main id="conteudo" className="mx-auto w-full max-w-md flex-1 px-6 py-24">
      <h1 className="text-2xl font-semibold">Entrar na área de gestão</h1>
      <p className="mt-4 text-muted">
        O acesso à área de gestão está reservado à direção do CCDM. O formulário de entrada será
        disponibilizado brevemente.
      </p>
    </main>
  );
}
