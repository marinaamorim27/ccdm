/**
 * Página provisória da Fase 2. Será substituída pelo novo design na Fase 3.
 * Não contém conteúdos institucionais: esses virão da base de dados.
 */
export default function HomePage() {
  return (
    <main
      id="conteudo"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-24"
    >
      <p className="text-sm tracking-widest text-muted uppercase">Em preparação</p>
      <h1 className="mt-4 text-4xl font-semibold">Centro Cultural e Desportivo de Macieira</h1>
      <p className="mt-6 max-w-prose text-lg text-muted">
        Esta é a base técnica do novo website do CCDM. O design e os conteúdos serão adicionados nas
        próximas fases.
      </p>
    </main>
  );
}
