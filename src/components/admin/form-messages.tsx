/** Mensagens no topo de um formulário: gravado com sucesso ou erro geral. */
export function FormMessages({ saved, error }: { saved?: string | null; error?: string | null }) {
  return (
    <>
      {saved ? (
        <p role="status" className="border-l-4 border-ink bg-white px-4 py-3 font-medium">
          {saved}
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="border-l-4 border-accent bg-white px-4 py-3 font-medium text-accent-ink"
        >
          {error}
        </p>
      ) : null}
    </>
  );
}
