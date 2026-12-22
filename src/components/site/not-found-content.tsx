import Link from "next/link";

export function NotFoundContent() {
  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 py-20 md:px-8"
    >
      <h1 className="font-cartaz text-6xl leading-none font-black uppercase md:text-8xl">
        Página não encontrada
      </h1>
      <p className="mt-6 max-w-prose text-lg text-muted">
        O endereço pode estar errado, ou o conteúdo foi retirado ou ainda não foi publicado.
      </p>
      <Link href="/" className="mt-8 self-start font-semibold underline underline-offset-4">
        Voltar à página inicial
      </Link>
    </main>
  );
}
