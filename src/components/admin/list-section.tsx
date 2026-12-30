import { InlineEditor } from "@/components/admin/inline-editor";

/** Uma lista do painel: explicação, botão de acrescentar e a lista num cartão. */
export function Section({
  id,
  title,
  showTitle = false,
  intro,
  add,
  children,
}: {
  id: string;
  title: string;
  /** Falso quando o separador já diz o mesmo: o título fica para os leitores de ecrã. */
  showTitle?: boolean;
  intro: string;
  /** Formulário de acrescentar e o nome do botão, por exemplo "+ Horário". */
  add?: { label: string; form: React.ReactNode } | null;
  children: React.ReactNode;
}) {
  // O título faz parte da caixa: ao fechá-la, a página volta a mostrá-lo.
  const text = (
    <>
      <h2 id={`${id}-titulo`} className={showTitle ? "mb-1 text-xl font-bold" : "sr-only"}>
        {title}
      </h2>
      <p className="max-w-xl text-muted">{intro}</p>
    </>
  );
  return (
    <section aria-labelledby={`${id}-titulo`}>
      {add ? (
        <InlineEditor summary={text} editLabel={add.label} add resetOnSave>
          {add.form}
        </InlineEditor>
      ) : (
        <div className="mb-4">{text}</div>
      )}
      <div className="border border-ink/15 bg-white px-4 [&_li:last-child>div]:border-b-0">
        {children}
      </div>
    </section>
  );
}
