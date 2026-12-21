import Link from "next/link";

export default function NotFound() {
  return (
    <main
      id="conteudo"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-24"
    >
      <p className="text-sm tracking-widest text-muted uppercase">Erro 404</p>
      <h1 className="mt-4 text-3xl font-semibold">Página não encontrada</h1>
      <p className="mt-4 text-muted">O endereço pode estar errado ou a página foi retirada.</p>
      <Link href="/" className="mt-8 self-start underline underline-offset-4">
        Voltar à página inicial
      </Link>
    </main>
  );
}
