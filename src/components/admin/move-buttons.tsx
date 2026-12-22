/**
 * "Subir" e "Descer" de um elemento numa lista ordenada. Cada botão é um
 * formulário próprio, para funcionar também sem JavaScript.
 */
export function MoveButtons({
  id,
  label,
  action,
  first,
  last,
}: {
  id: string;
  /** Nome do elemento, para os leitores de ecrã ("Subir «Futebol»"). */
  label: string;
  action: (formData: FormData) => Promise<void>;
  first: boolean;
  last: boolean;
}) {
  const buttonClass =
    "min-h-11 min-w-11 border border-ink/30 px-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex gap-1">
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="direction" value="up" />
        <button
          type="submit"
          disabled={first}
          aria-label={`Subir «${label}»`}
          className={buttonClass}
        >
          Subir
        </button>
      </form>
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="direction" value="down" />
        <button
          type="submit"
          disabled={last}
          aria-label={`Descer «${label}»`}
          className={buttonClass}
        >
          Descer
        </button>
      </form>
    </div>
  );
}
