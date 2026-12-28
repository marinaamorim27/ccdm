import Link from "next/link";
import type { EventSummary } from "@/lib/data/types";
import { formatEventDate } from "@/lib/format/dates";

/** Lista de eventos (fundo claro): dia e mês grandes, título, hora e local. */
export function EventList({
  events,
  headingLevel = 3,
  showYear = false,
  showActivity = true,
  className = "",
}: {
  events: EventSummary[];
  /** Mostrar o ano (eventos passados). */
  showYear?: boolean;
  /** Falso na página da própria atividade, onde o nome seria repetido. */
  showActivity?: boolean;
  headingLevel?: 2 | 3;
  className?: string;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <ol className={className}>
      {events.map((event) => {
        const date = formatEventDate(event.startsAt);
        const time = event.allDay ? null : date.time;
        return (
          <li
            key={event.slug}
            className="grid grid-cols-[5rem_1fr] gap-x-5 border-t-2 border-ink py-5 md:grid-cols-[7rem_1fr_16rem]"
          >
            <time dateTime={date.dateTime} className="leading-none">
              <span className="block font-cartaz text-4xl font-bold">{date.day}</span>
              <span className="mt-1 block text-lg">
                {date.month}
                {showYear ? <span className="block text-base text-muted">{date.year}</span> : null}
              </span>
            </time>
            <div>
              <Heading className="text-xl font-semibold text-balance md:text-2xl">
                <Link href={`/agenda/${event.slug}`} className="hover:text-accent-ink">
                  {event.title}
                </Link>
              </Heading>
              {showActivity && event.activityName ? (
                <p className="mt-1 text-muted">{event.activityName}</p>
              ) : null}
            </div>
            <p className="col-start-2 mt-2 text-muted md:col-start-3 md:mt-0">
              <span className="inline-block first-letter:uppercase">{date.weekday}</span>
              {time ? `, ${time}` : ""}
              {event.place ? <span className="block">{event.place}</span> : null}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
