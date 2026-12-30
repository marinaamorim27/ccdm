import Link from "next/link";
import { StatusBadge } from "@/components/admin/status-badge";
import { DISPLAY_STATUS_LABEL, type DisplayStatus } from "@/lib/admin/status";

export type ContentRow = {
  id: string;
  title: string;
  status: DisplayStatus;
  /** Texto da data já formatado (publicação ou data do evento). */
  date: string | null;
  author: string | null;
  /** Etiqueta extra junto ao estado, por exemplo "Em destaque". */
  note?: string;
  /** Atividade associada; `null` quando não tem. Sem este campo, não se mostra nada. */
  activity?: string | null;
};

function NoteBadge({ children }: { children: string }) {
  return (
    <span className="inline-block bg-accent-ink px-2 py-0.5 text-sm font-medium whitespace-nowrap text-white">
      {children}
    </span>
  );
}

function ActivityLine({ activity }: { activity: ContentRow["activity"] }) {
  if (activity === undefined) return null;
  return <span className="block text-sm text-muted">{activity ?? "Sem atividade"}</span>;
}

/** Lista de conteúdos: tabela no computador, cartões no telemóvel. */
export function ContentList({
  items,
  basePath,
  emptyText,
  dateLabel = "Data",
}: {
  items: ContentRow[];
  basePath: string;
  emptyText: string;
  dateLabel?: string;
}) {
  if (items.length === 0) {
    return (
      <p className="border border-dashed border-rule bg-white px-4 py-8 text-muted">{emptyText}</p>
    );
  }
  return (
    <>
      <table className="hidden w-full border-collapse bg-white text-left md:table">
        <thead>
          <tr className="border-b-2 border-ink text-sm">
            <th scope="col" className="px-4 py-3 font-semibold">
              Título
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Estado
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              {dateLabel}
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Autor
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-ink/10">
              <td className="px-4 py-3">
                <Link
                  href={`${basePath}/${item.id}`}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  {item.title}
                </Link>
                <ActivityLine activity={item.activity} />
              </td>
              <td className="px-4 py-3">
                <span className="flex flex-wrap gap-2">
                  <StatusBadge status={item.status} />
                  {item.note ? <NoteBadge>{item.note}</NoteBadge> : null}
                </span>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-muted">{item.date ?? "—"}</td>
              <td className="max-w-48 truncate px-4 py-3 text-muted">{item.author ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="flex flex-col gap-3 md:hidden">
        {items.map((item) => (
          <li key={item.id} className="border border-ink/15 bg-white">
            <Link href={`${basePath}/${item.id}`} className="block px-4 py-3">
              <span className="block font-medium break-words">{item.title}</span>
              <ActivityLine activity={item.activity} />
              <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                <StatusBadge status={item.status} />
                {item.note ? <NoteBadge>{item.note}</NoteBadge> : null}
                {item.date ? <span>{item.date}</span> : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Pesquisa e filtro por estado (formulário GET: o endereço guarda a escolha). */
export function ListFilters({
  q,
  status,
  extra,
}: {
  q: string;
  status: string;
  extra?: React.ReactNode;
}) {
  return (
    <form method="get" role="search" className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex flex-1 flex-col gap-1">
        <label htmlFor="pesquisa" className="text-sm font-medium">
          Pesquisar pelo título
        </label>
        <input
          id="pesquisa"
          name="q"
          type="search"
          defaultValue={q}
          className="h-11 border border-ink/30 bg-white px-3 text-base"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="estado" className="text-sm font-medium">
          Estado
        </label>
        <select
          id="estado"
          name="estado"
          defaultValue={status}
          className="h-11 border border-ink/30 bg-white px-3 text-base"
        >
          <option value="">Todos</option>
          {(Object.keys(DISPLAY_STATUS_LABEL) as DisplayStatus[]).map((key) => (
            <option key={key} value={key}>
              {DISPLAY_STATUS_LABEL[key]}
            </option>
          ))}
        </select>
      </div>
      {extra}
      <button type="submit" className="h-11 border-2 border-ink px-5 font-medium">
        Filtrar
      </button>
    </form>
  );
}

export function Pagination({
  page,
  totalPages,
  basePath,
  query,
}: {
  page: number;
  totalPages: number;
  basePath: string;
  query: Record<string, string>;
}) {
  if (totalPages <= 1) return null;
  const href = (target: number) => {
    const params = new URLSearchParams({ ...query, pagina: String(target) });
    for (const [key, value] of [...params.entries()]) if (!value) params.delete(key);
    return `${basePath}?${params.toString()}`;
  };
  return (
    <nav aria-label="Páginas" className="mt-6 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link
          href={href(page - 1)}
          className="min-h-11 content-center underline underline-offset-4"
        >
          Anterior
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted">
        Página {page} de {totalPages}
      </span>
      {page < totalPages ? (
        <Link
          href={href(page + 1)}
          className="min-h-11 content-center underline underline-offset-4"
        >
          Seguinte
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
