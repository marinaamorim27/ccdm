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
  fields = {},
}: {
  id: string;
  /** Nome do elemento, para os leitores de ecrã ("Subir «Futebol»"). */
  label: string;
  action: (formData: FormData) => Promise<void>;
  first: boolean;
  last: boolean;
  /** Campos escondidos extra (por exemplo, a galeria a que a fotografia pertence). */
  fields?: Record<string, string>;
}) {
  const hidden = Object.entries(fields).map(([name, value]) => (
    <input key={name} type="hidden" name={name} value={value} />
  ));
  const buttonClass =
    "min-h-11 min-w-11 border border-ink/30 px-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex gap-1">
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        {hidden}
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
        {hidden}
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
