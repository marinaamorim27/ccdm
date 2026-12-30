import type { ResultItem } from "@/lib/data/types";

/** Últimos resultados de uma atividade (só os publicados). */
export function ResultList({ results }: { results: ResultItem[] }) {
  return (
    <ul className="space-y-4">
      {results.map((result, index) => (
        <li key={index} className="border-b border-rule pb-4">
          <p className="flex items-baseline justify-between gap-4">
            <span className="font-semibold">
              {result.team}
              {result.opponent ? <span className="font-normal"> – {result.opponent}</span> : null}
            </span>
            <span className="shrink-0 text-xl font-black tabular-nums">{result.score}</span>
          </p>
          <p className="text-sm text-muted">
            {[result.playedOn, result.venue, result.competition].filter(Boolean).join(" · ")}
          </p>
        </li>
      ))}
    </ul>
  );
}
