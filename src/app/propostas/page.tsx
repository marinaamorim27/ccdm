import Link from "next/link";

export default function PropostasPage() {
  return (
    <main id="conteudo" className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
      <h1 className="text-3xl font-semibold">Propostas da página inicial</h1>
      <p className="mt-4 text-muted">
        Duas direções visuais para o novo site do CCDM, com os mesmos conteúdos de exemplo. Depois
        da escolha, a proposta escolhida passa a ser a página inicial e esta área é apagada.
      </p>
      <ul className="mt-10 divide-y divide-rule border-y border-rule">
        <li>
          <Link
            href="/propostas/a"
            className="block py-5 text-xl font-medium hover:text-accent-ink"
          >
            Proposta A: Cartaz
          </Link>
        </li>
        <li>
          <Link
            href="/propostas/b"
            className="block py-5 text-xl font-medium hover:text-accent-ink"
          >
            Proposta B: Jornal da terra
          </Link>
        </li>
      </ul>
    </main>
  );
}
