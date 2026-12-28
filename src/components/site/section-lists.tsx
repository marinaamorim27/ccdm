import { formatRating } from "@/lib/activities/sections";
import type { SectionItem, Standing } from "@/lib/data/types";

/** Jogadores, equipa técnica ou membros: nome e função, em colunas. */
export function PeopleList({ items }: { items: SectionItem[] }) {
  return (
    <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item, index) => (
        <li key={index} className="border-b border-rule py-3">
          <p className="text-lg font-semibold">{item.title}</p>
          {item.detail ? <p className="text-muted">{item.detail}</p> : null}
        </li>
      ))}
    </ul>
  );
}

/** Peças, prémios ou outra lista: data à esquerda, título e descrição. */
export function SimpleList({ items }: { items: SectionItem[] }) {
  const dated = items.some((item) => item.date);
  return (
    <ul className="max-w-3xl">
      {items.map((item, index) => (
        <li
          key={index}
          className={`border-b border-rule py-4 ${dated ? "sm:grid sm:grid-cols-[10rem_1fr] sm:gap-x-5" : ""}`}
        >
          {dated ? <p className="text-muted">{item.date}</p> : null}
          <div>
            <p className="text-xl font-semibold">{item.title}</p>
            {item.detail ? <p className="mt-1 text-muted">{item.detail}</p> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Livros do clube: primeiro o próximo, depois os lidos com a nota do grupo. */
export function BookList({ items }: { items: SectionItem[] }) {
  const next = items.filter((item) => item.isNext);
  const read = items.filter((item) => !item.isNext);
  return (
    <div className="max-w-3xl space-y-10">
      {next.length > 0 ? (
        <ul className="space-y-4">
          {next.map((item, index) => (
            <li key={index} className="border-l-8 border-accent bg-white px-5 py-4">
              <p className="font-semibold text-accent-ink">Próximo livro</p>
              <p className="mt-1 text-2xl font-bold text-balance">{item.title}</p>
              <p className="text-muted">{[item.detail, item.date].filter(Boolean).join(" · ")}</p>
            </li>
          ))}
        </ul>
      ) : null}
      {read.length > 0 ? (
        <div>
          <h3 className="text-xl font-bold">Já lemos</h3>
          <ul className="mt-2">
            {read.map((item, index) => (
              <li
                key={index}
                className="flex items-baseline justify-between gap-5 border-b border-rule py-4"
              >
                <div>
                  <p className="text-xl font-semibold">{item.title}</p>
                  <p className="text-muted">
                    {[item.detail, item.date].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {item.rating === null ? null : (
                  <p className="shrink-0 tabular-nums">
                    <span className="sr-only">Nota: </span>
                    <span className="text-3xl font-black">{formatRating(item.rating)}</span>
                    <span className="text-muted">/10</span>
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** O lugar do clube na tabela, com ligação para a classificação completa. */
export function StandingView({ standing }: { standing: Standing }) {
  const { position, points, played, competition, url, updatedOn } = standing;
  const facts = [
    { label: "Pontos", value: points },
    { label: "Jogos", value: played },
  ].filter((fact) => fact.value !== null);
  return (
    <div>
      {competition ? <p className="text-lg font-semibold">{competition}</p> : null}
      <dl className="mt-4 flex flex-wrap items-end gap-x-12 gap-y-6">
        <div className="flex flex-col-reverse">
          <dt className="text-muted">Lugar</dt>
          <dd className="font-cartaz text-7xl leading-none font-black text-accent-ink">
            {position}.º
          </dd>
        </div>
        {facts.map((fact) => (
          <div key={fact.label} className="flex flex-col-reverse">
            <dt className="text-muted">{fact.label}</dt>
            <dd className="font-cartaz text-5xl leading-none font-black">{fact.value}</dd>
          </div>
        ))}
      </dl>
      {updatedOn ? <p className="mt-6 text-muted">Atualizado a {updatedOn}.</p> : null}
      {url ? (
        <a
          href={url}
          rel="noopener noreferrer"
          target="_blank"
          className="mt-2 inline-block font-semibold underline underline-offset-4"
        >
          Ver a classificação completa
        </a>
      ) : null}
    </div>
  );
}
